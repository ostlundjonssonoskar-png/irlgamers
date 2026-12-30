import type { PoolClient } from "pg";
import type Stripe from "stripe";
import { getBuyersPackage } from "@/lib/buyers-packages";
import { query, withTransaction } from "@/lib/db";

export type BuyersWallet = {
  userId: string;
  balance: number;
  received: number;
};

type WalletRow = {
  user_id: string;
  balance: number;
  received: number;
};

type PurchaseRow = {
  id: string;
  user_id: string;
  package_id: string;
  buyers_amount: number;
  amount_ore: number;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  status: string;
  credited_amount: number;
  clawed_back: number;
  held_amount: number;
};

async function ensureWallet(client: PoolClient, userId: string): Promise<void> {
  await client.query(
    `INSERT INTO buyers_wallets (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId],
  );
}

async function lockWallets(client: PoolClient, userIds: string[]): Promise<Map<string, WalletRow>> {
  const unique = [...new Set(userIds)].sort();
  for (const userId of unique) {
    await ensureWallet(client, userId);
  }
  const result = await client.query<WalletRow>(
    `SELECT user_id::text, balance, received
     FROM buyers_wallets
     WHERE user_id = ANY($1::bigint[])
     ORDER BY user_id
     FOR UPDATE`,
    [unique],
  );
  return new Map(result.rows.map((row) => [row.user_id, row]));
}

async function writeLedger(
  client: PoolClient,
  input: {
    userId: string;
    delta: number;
    balanceAfter: number;
    receivedAfter: number;
    kind: string;
    counterpartUserId?: string | null;
    channelId?: string | null;
    purchaseId?: string | null;
    chatMessageId?: string | null;
    stripeEventId?: string | null;
    note?: string | null;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO buyers_ledger (
       user_id, delta, balance_after, received_after, kind,
       counterpart_user_id, channel_id, purchase_id, chat_message_id, stripe_event_id, note
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      input.userId,
      input.delta,
      input.balanceAfter,
      input.receivedAfter,
      input.kind,
      input.counterpartUserId ?? null,
      input.channelId ?? null,
      input.purchaseId ?? null,
      input.chatMessageId ?? null,
      input.stripeEventId ?? null,
      input.note ?? null,
    ],
  );
}

export async function getBuyersWallet(userId: string): Promise<BuyersWallet> {
  await query(
    `INSERT INTO buyers_wallets (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId],
  );
  const result = await query<WalletRow>(
    "SELECT user_id::text, balance, received FROM buyers_wallets WHERE user_id = $1",
    [userId],
  );
  const row = result.rows[0];
  return {
    userId,
    balance: row?.balance ?? 0,
    received: row?.received ?? 0,
  };
}

export async function getReceivedBuyers(userId: string): Promise<number> {
  const wallet = await getBuyersWallet(userId);
  return wallet.received;
}

async function claimStripeEvent(client: PoolClient, eventId: string, eventType: string): Promise<boolean> {
  const result = await client.query(
    `INSERT INTO buyers_stripe_events (event_id, event_type)
     VALUES ($1, $2)
     ON CONFLICT (event_id) DO NOTHING`,
    [eventId, eventType],
  );
  return (result.rowCount ?? 0) > 0;
}

function paymentIntentId(session: Stripe.Checkout.Session): string | null {
  if (!session.payment_intent) {
    return null;
  }
  return typeof session.payment_intent === "string"
    ? session.payment_intent
    : session.payment_intent.id;
}

export async function creditBuyersCheckout(
  eventId: string,
  eventType: string,
  session: Stripe.Checkout.Session,
): Promise<void> {
  if (session.mode !== "payment" || session.metadata?.kind !== "buyers") {
    return;
  }
  if (session.payment_status !== "paid") {
    return;
  }

  const userId = session.client_reference_id ?? session.metadata?.userId ?? null;
  const pack = getBuyersPackage(session.metadata?.packageId);
  if (!userId || !pack) {
    return;
  }

  await withTransaction(async (client) => {
    if (!(await claimStripeEvent(client, eventId, eventType))) {
      return;
    }

    const existing = await client.query<PurchaseRow>(
      `SELECT id::text, user_id::text, package_id, buyers_amount, amount_ore,
              stripe_session_id, stripe_payment_intent_id, status,
              credited_amount, clawed_back, held_amount
       FROM buyers_purchases
       WHERE stripe_session_id = $1
       FOR UPDATE`,
      [session.id],
    );
    if (existing.rows[0]?.status === "paid" || (existing.rows[0]?.credited_amount ?? 0) > 0) {
      return;
    }

    const purchase = existing.rows[0]
      ? existing.rows[0]
      : (
          await client.query<PurchaseRow>(
            `INSERT INTO buyers_purchases (
               user_id, package_id, buyers_amount, amount_ore, stripe_session_id,
               stripe_payment_intent_id, status, credited_amount
             ) VALUES ($1,$2,$3,$4,$5,$6,'paid',$3)
             RETURNING id::text, user_id::text, package_id, buyers_amount, amount_ore,
                       stripe_session_id, stripe_payment_intent_id, status,
                       credited_amount, clawed_back, held_amount`,
            [userId, pack.id, pack.buyers, pack.priceOre, session.id, paymentIntentId(session)],
          )
        ).rows[0];

    if (existing.rows[0]) {
      await client.query(
        `UPDATE buyers_purchases
         SET status = 'paid', credited_amount = buyers_amount,
             stripe_payment_intent_id = COALESCE($2, stripe_payment_intent_id),
             updated_at = now()
         WHERE id = $1`,
        [purchase.id, paymentIntentId(session)],
      );
    }

    const wallets = await lockWallets(client, [userId]);
    const wallet = wallets.get(userId)!;
    const nextBalance = wallet.balance + pack.buyers;
    await client.query(
      "UPDATE buyers_wallets SET balance = $2, updated_at = now() WHERE user_id = $1",
      [userId, nextBalance],
    );
    await writeLedger(client, {
      userId,
      delta: pack.buyers,
      balanceAfter: nextBalance,
      receivedAfter: wallet.received,
      kind: "purchase",
      purchaseId: purchase.id,
      stripeEventId: eventId,
      note: pack.id,
    });
  });
}

export async function sendBuyers(input: {
  senderId: string;
  channelId: string;
  streamerId: string;
  amount: number;
  message?: string;
}): Promise<{ balance: number }> {
  if (!Number.isInteger(input.amount) || input.amount < 1 || input.amount > 25000) {
    throw new Error("Ogiltigt antal Buyers.");
  }
  if (input.senderId === input.streamerId) {
    throw new Error("Du kan inte skicka Buyers till dig själv.");
  }

  return withTransaction(async (client) => {
    const wallets = await lockWallets(client, [input.senderId, input.streamerId]);
    const sender = wallets.get(input.senderId)!;
    const streamer = wallets.get(input.streamerId)!;
    if (sender.balance < input.amount) {
      throw new Error("Otillräckligt saldo.");
    }

    const senderBalance = sender.balance - input.amount;
    const streamerReceived = streamer.received + input.amount;
    await client.query(
      "UPDATE buyers_wallets SET balance = $2, updated_at = now() WHERE user_id = $1",
      [input.senderId, senderBalance],
    );
    await client.query(
      "UPDATE buyers_wallets SET received = $2, updated_at = now() WHERE user_id = $1",
      [input.streamerId, streamerReceived],
    );

    const body =
      input.message?.trim().slice(0, 300) ||
      `skickade ${input.amount} Buyers`;
    const chat = await client.query<{ id: string }>(
      `INSERT INTO live_chat_messages (channel_id, user_id, body, kind, buyers_amount)
       VALUES ($1, $2, $3, 'buyers', $4)
       RETURNING id::text`,
      [input.channelId, input.senderId, body, input.amount],
    );

    await writeLedger(client, {
      userId: input.senderId,
      delta: -input.amount,
      balanceAfter: senderBalance,
      receivedAfter: sender.received,
      kind: "send",
      counterpartUserId: input.streamerId,
      channelId: input.channelId,
      chatMessageId: chat.rows[0]?.id ?? null,
    });
    await writeLedger(client, {
      userId: input.streamerId,
      delta: input.amount,
      balanceAfter: streamer.balance,
      receivedAfter: streamerReceived,
      kind: "receive",
      counterpartUserId: input.senderId,
      channelId: input.channelId,
      chatMessageId: chat.rows[0]?.id ?? null,
    });

    return { balance: senderBalance };
  });
}

async function findPurchaseByPaymentIntent(
  client: PoolClient,
  paymentIntentIdValue: string,
): Promise<PurchaseRow | null> {
  const result = await client.query<PurchaseRow>(
    `SELECT id::text, user_id::text, package_id, buyers_amount, amount_ore,
            stripe_session_id, stripe_payment_intent_id, status,
            credited_amount, clawed_back, held_amount
     FROM buyers_purchases
     WHERE stripe_payment_intent_id = $1
     FOR UPDATE`,
    [paymentIntentIdValue],
  );
  return result.rows[0] ?? null;
}

async function clawBackBuyers(
  client: PoolClient,
  purchase: PurchaseRow,
  amount: number,
  kind: string,
  eventId: string,
): Promise<number> {
  if (amount <= 0) {
    return 0;
  }

  const wallets = await lockWallets(client, [purchase.user_id]);
  const buyer = wallets.get(purchase.user_id)!;
  const fromBalance = Math.min(buyer.balance, amount);
  let remaining = amount - fromBalance;
  const buyerBalance = buyer.balance - fromBalance;

  if (fromBalance > 0) {
    await client.query(
      "UPDATE buyers_wallets SET balance = $2, updated_at = now() WHERE user_id = $1",
      [purchase.user_id, buyerBalance],
    );
    await writeLedger(client, {
      userId: purchase.user_id,
      delta: -fromBalance,
      balanceAfter: buyerBalance,
      receivedAfter: buyer.received,
      kind,
      purchaseId: purchase.id,
      stripeEventId: eventId,
    });
  }

  if (remaining > 0) {
    const sends = await client.query<{
      counterpart_user_id: string;
      delta: number;
    }>(
      `SELECT counterpart_user_id::text, delta
       FROM buyers_ledger
       WHERE user_id = $1 AND kind = 'send' AND created_at >= (
         SELECT created_at FROM buyers_purchases WHERE id = $2
       )
       ORDER BY id DESC`,
      [purchase.user_id, purchase.id],
    );

    for (const send of sends.rows) {
      if (remaining <= 0 || !send.counterpart_user_id) {
        break;
      }
      const take = Math.min(remaining, Math.abs(send.delta));
      const locked = await lockWallets(client, [send.counterpart_user_id]);
      const streamer = locked.get(send.counterpart_user_id)!;
      const recovered = Math.min(take, streamer.received);
      if (recovered <= 0) {
        continue;
      }
      const nextReceived = streamer.received - recovered;
      await client.query(
        "UPDATE buyers_wallets SET received = $2, updated_at = now() WHERE user_id = $1",
        [send.counterpart_user_id, nextReceived],
      );
      await writeLedger(client, {
        userId: send.counterpart_user_id,
        delta: -recovered,
        balanceAfter: streamer.balance,
        receivedAfter: nextReceived,
        kind: `${kind}_streamer`,
        counterpartUserId: purchase.user_id,
        purchaseId: purchase.id,
        stripeEventId: eventId,
      });
      remaining -= recovered;
    }
  }

  return amount - remaining;
}

export async function handleBuyersRefund(
  eventId: string,
  charge: Stripe.Charge,
): Promise<void> {
  const paymentIntent =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id;
  if (!paymentIntent) {
    return;
  }

  await withTransaction(async (client) => {
    if (!(await claimStripeEvent(client, eventId, "charge.refunded"))) {
      return;
    }
    const purchase = await findPurchaseByPaymentIntent(client, paymentIntent);
    if (!purchase || purchase.credited_amount <= 0) {
      return;
    }
    const refundedOre = charge.amount_refunded ?? 0;
    const target = Math.min(
      purchase.credited_amount,
      Math.round((purchase.buyers_amount * refundedOre) / Math.max(purchase.amount_ore, 1)),
    );
    const need = Math.max(0, target - purchase.clawed_back);
    const recovered = await clawBackBuyers(client, purchase, need, "refund", eventId);
    await client.query(
      `UPDATE buyers_purchases
       SET clawed_back = clawed_back + $2,
           held_amount = GREATEST(held_amount - $2, 0),
           status = CASE WHEN $3 >= amount_ore THEN 'refunded' ELSE status END,
           updated_at = now()
       WHERE id = $1`,
      [purchase.id, recovered, refundedOre],
    );
  });
}

export async function handleBuyersDisputeCreated(
  eventId: string,
  dispute: Stripe.Dispute,
): Promise<void> {
  const paymentIntent =
    typeof dispute.payment_intent === "string"
      ? dispute.payment_intent
      : dispute.payment_intent?.id;
  if (!paymentIntent) {
    return;
  }

  await withTransaction(async (client) => {
    if (!(await claimStripeEvent(client, eventId, "charge.dispute.created"))) {
      return;
    }
    const purchase = await findPurchaseByPaymentIntent(client, paymentIntent);
    if (!purchase || purchase.status === "disputed") {
      return;
    }
    const need = Math.max(0, purchase.credited_amount - purchase.clawed_back - purchase.held_amount);
    const recovered = await clawBackBuyers(client, purchase, need, "dispute_hold", eventId);
    await client.query(
      `UPDATE buyers_purchases
       SET held_amount = held_amount + $2, status = 'disputed', updated_at = now()
       WHERE id = $1`,
      [purchase.id, recovered],
    );
  });
}

export async function handleBuyersDisputeClosed(
  eventId: string,
  dispute: Stripe.Dispute,
): Promise<void> {
  const paymentIntent =
    typeof dispute.payment_intent === "string"
      ? dispute.payment_intent
      : dispute.payment_intent?.id;
  if (!paymentIntent) {
    return;
  }

  await withTransaction(async (client) => {
    if (!(await claimStripeEvent(client, eventId, "charge.dispute.closed"))) {
      return;
    }
    const purchase = await findPurchaseByPaymentIntent(client, paymentIntent);
    if (!purchase) {
      return;
    }

    if (dispute.status === "won") {
      const holds = await client.query<{
        user_id: string;
        delta: number;
        kind: string;
      }>(
        `SELECT user_id::text, delta, kind
         FROM buyers_ledger
         WHERE purchase_id = $1 AND kind IN ('dispute_hold', 'dispute_hold_streamer')
         ORDER BY id`,
        [purchase.id],
      );
      for (const hold of holds.rows) {
        const restore = Math.abs(hold.delta);
        const wallets = await lockWallets(client, [hold.user_id]);
        const wallet = wallets.get(hold.user_id)!;
        if (hold.kind === "dispute_hold") {
          const nextBalance = wallet.balance + restore;
          await client.query(
            "UPDATE buyers_wallets SET balance = $2, updated_at = now() WHERE user_id = $1",
            [hold.user_id, nextBalance],
          );
          await writeLedger(client, {
            userId: hold.user_id,
            delta: restore,
            balanceAfter: nextBalance,
            receivedAfter: wallet.received,
            kind: "dispute_release",
            purchaseId: purchase.id,
            stripeEventId: eventId,
          });
        } else {
          const nextReceived = wallet.received + restore;
          await client.query(
            "UPDATE buyers_wallets SET received = $2, updated_at = now() WHERE user_id = $1",
            [hold.user_id, nextReceived],
          );
          await writeLedger(client, {
            userId: hold.user_id,
            delta: restore,
            balanceAfter: wallet.balance,
            receivedAfter: nextReceived,
            kind: "dispute_release_streamer",
            purchaseId: purchase.id,
            stripeEventId: eventId,
          });
        }
      }
      await client.query(
        `UPDATE buyers_purchases
         SET held_amount = 0, status = 'paid', updated_at = now()
         WHERE id = $1`,
        [purchase.id],
      );
      return;
    }

    await client.query(
      `UPDATE buyers_purchases
       SET clawed_back = clawed_back + held_amount,
           held_amount = 0,
           status = 'dispute_lost',
           updated_at = now()
       WHERE id = $1`,
      [purchase.id],
    );
  });
}
