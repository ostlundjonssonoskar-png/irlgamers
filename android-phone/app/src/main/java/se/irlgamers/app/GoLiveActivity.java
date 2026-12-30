package se.irlgamers.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.SurfaceHolder;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import com.pedro.common.ConnectChecker;
import com.pedro.library.rtmp.RtmpCamera2;
import com.pedro.library.view.OpenGlView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class GoLiveActivity extends Activity implements ConnectChecker {
    private static final String SITE = "https://www.irlgamers.se";
    private static final int PERMISSION_REQUEST = 41;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private OpenGlView preview;
    private RtmpCamera2 camera;
    private WebView siteView;
    private EditText titleInput;
    private Spinner categorySpinner;
    private Button startButton;
    private Button muteButton;
    private TextView statusText;
    private TextView timerText;
    private final List<String> categoryIds = new ArrayList<>();
    private String publishUrl;
    private boolean wantLive;
    private boolean muted;
    private boolean surfaceReady;
    private boolean permissionsReady;
    private boolean ingestRequested;
    private long liveStartedAt;
    private ConnectivityManager.NetworkCallback networkCallback;

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (!wantLive || liveStartedAt == 0) {
                return;
            }
            long seconds = (SystemClock.elapsedRealtime() - liveStartedAt) / 1000;
            timerText.setText(String.format("%02d:%02d:%02d", seconds / 3600, (seconds / 60) % 60, seconds % 60));
            handler.postDelayed(this, 1000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().flush();
        buildUi();
        camera = new RtmpCamera2(preview, this);
        explainAndRequestPermissions();
        loadIngest();
        watchNetwork();
    }

    private void buildUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#060b18"));
        root.setPadding(24, 24, 24, 24);

        preview = new OpenGlView(this);
        preview.getHolder().addCallback(new SurfaceHolder.Callback() {
            @Override
            public void surfaceCreated(SurfaceHolder holder) {
            }

            @Override
            public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {
                surfaceReady = holder.getSurface() != null && holder.getSurface().isValid();
                startPreviewIfReady();
            }

            @Override
            public void surfaceDestroyed(SurfaceHolder holder) {
                surfaceReady = false;
                if (camera != null && camera.isOnPreview() && !camera.isStreaming()) {
                    camera.stopPreview();
                }
            }
        });
        root.addView(preview, new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        titleInput = field("Titel");
        root.addView(titleInput);

        categorySpinner = new Spinner(this);
        root.addView(categorySpinner);

        statusText = label("Hämtar sändningsuppgifter…");
        root.addView(statusText);
        timerText = label("00:00:00");
        timerText.setTextSize(22);
        timerText.setGravity(Gravity.CENTER);
        root.addView(timerText);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        Button switchButton = action("Byt kamera");
        switchButton.setOnClickListener(view -> {
            if (camera != null && camera.isOnPreview()) {
                camera.switchCamera();
            }
        });
        muteButton = action("Stäng av mikrofon");
        muteButton.setOnClickListener(view -> toggleMute());
        row.addView(switchButton, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        row.addView(muteButton, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(row);

        startButton = action("Starta sändning");
        startButton.setBackgroundColor(Color.parseColor("#2f7bff"));
        startButton.setOnClickListener(view -> toggleLive());
        root.addView(startButton);

        siteView = createSiteView();
        root.addView(siteView, new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0));
        setContentView(root);
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private WebView createSiteView() {
        WebView view = new WebView(this);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view, true);
        view.addJavascriptInterface(new SiteBridge(), "IRLGamers");
        view.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView loaded, String url) {
                if (ingestRequested || url == null || !url.startsWith(SITE)) {
                    return;
                }
                ingestRequested = true;
                requestIngest();
            }

            @Override
            public void onReceivedError(WebView loaded, int errorCode, String description, String failingUrl) {
                statusText.setText("Sajten kunde inte nås. Kontrollera nätverket och försök igen.");
            }
        });
        return view;
    }

    private EditText field(String hint) {
        EditText input = new EditText(this);
        input.setHint(hint);
        input.setHintTextColor(Color.parseColor("#8ea2cc"));
        input.setTextColor(Color.WHITE);
        input.setBackgroundColor(Color.parseColor("#0f1a36"));
        input.setPadding(20, 16, 20, 16);
        return input;
    }

    private TextView label(String text) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextColor(Color.parseColor("#c5d4f2"));
        view.setPadding(0, 12, 0, 12);
        return view;
    }

    private Button action(String text) {
        Button button = new Button(this);
        button.setText(text);
        button.setAllCaps(false);
        button.setTextColor(Color.WHITE);
        button.setBackgroundColor(Color.parseColor("#142347"));
        return button;
    }

    private void explainAndRequestPermissions() {
        boolean cameraOk = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
        boolean micOk = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        if (cameraOk && micOk) {
            permissionsReady = true;
            startPreviewIfReady();
            return;
        }
        new AlertDialog.Builder(this)
            .setTitle(R.string.permission_title)
            .setMessage(getString(R.string.camera_reason) + "\n\n" + getString(R.string.mic_reason) + "\n\n" + getString(R.string.notification_reason))
            .setPositiveButton(R.string.permission_continue, (dialog, which) -> {
                if (android.os.Build.VERSION.SDK_INT >= 33) {
                    requestPermissions(
                        new String[] {
                            Manifest.permission.CAMERA,
                            Manifest.permission.RECORD_AUDIO,
                            Manifest.permission.POST_NOTIFICATIONS
                        },
                        PERMISSION_REQUEST);
                } else {
                    requestPermissions(
                        new String[] { Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO },
                        PERMISSION_REQUEST);
                }
            })
            .setCancelable(false)
            .show();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != PERMISSION_REQUEST) {
            return;
        }
        boolean granted = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
            && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        if (!granted) {
            statusText.setText(R.string.permission_denied);
            return;
        }
        permissionsReady = true;
        startPreviewIfReady();
    }

    private void startPreviewIfReady() {
        if (!permissionsReady || !surfaceReady || camera == null || camera.isOnPreview()) {
            return;
        }
        try {
            camera.startPreview();
        } catch (RuntimeException error) {
            statusText.setText("Kameran kunde inte startas.");
        }
    }

    private void toggleMute() {
        muted = !muted;
        if (muted) {
            camera.disableAudio();
            muteButton.setText("Slå på mikrofon");
        } else {
            camera.enableAudio();
            muteButton.setText("Stäng av mikrofon");
        }
    }

    private void toggleLive() {
        if (wantLive) {
            stopLive();
            return;
        }
        if (publishUrl == null) {
            Toast.makeText(this, "Ingen streamnyckel. Logga in och skapa en kanal.", Toast.LENGTH_LONG).show();
            statusText.setText("Ingen streamnyckel. Logga in på sajten och skapa en kanal.");
            loadIngest();
            return;
        }
        saveChannel();
        if (!surfaceReady) {
            Toast.makeText(this, "Kamerabilden är inte redo än.", Toast.LENGTH_LONG).show();
            return;
        }
        wantLive = true;
        startButton.setText("Stoppa sändning");
        statusText.setText("Ansluter…");
        if (!startForegroundStream()) {
            wantLive = false;
            startButton.setText("Starta sändning");
            statusText.setText("Sändningen kunde inte startas i bakgrunden.");
            return;
        }
        beginStream();
    }

    private void beginStream() {
        if (!camera.isStreaming()) {
            if (!camera.prepareAudio() || !camera.prepareVideo(1280, 720, 30, 2500 * 1024, 2, 90)) {
                failLive("Kameran eller mikrofonen kunde inte startas.");
                return;
            }
            if (muted) {
                camera.disableAudio();
            }
            camera.startStream(publishUrl);
        }
    }

    private boolean startForegroundStream() {
        try {
            Intent intent = new Intent(this, StreamService.class);
            if (android.os.Build.VERSION.SDK_INT >= 26) {
                startForegroundService(intent);
            } else {
                startService(intent);
            }
            return true;
        } catch (RuntimeException error) {
            return false;
        }
    }

    private void stopForegroundStream() {
        stopService(new Intent(this, StreamService.class));
    }

    private void failLive(String message) {
        wantLive = false;
        liveStartedAt = 0;
        handler.removeCallbacks(tick);
        timerText.setText("00:00:00");
        if (camera != null && camera.isStreaming()) {
            camera.stopStream();
        }
        startButton.setText("Starta sändning");
        statusText.setText(message);
        stopForegroundStream();
        startPreviewIfReady();
    }

    private void stopLive() {
        wantLive = false;
        liveStartedAt = 0;
        handler.removeCallbacks(tick);
        timerText.setText("00:00:00");
        if (camera.isStreaming()) {
            camera.stopStream();
        }
        startButton.setText("Starta sändning");
        statusText.setText("Sändningen är stoppad.");
        stopForegroundStream();
        startPreviewIfReady();
    }

    private void loadIngest() {
        ingestRequested = false;
        publishUrl = null;
        statusText.setText("Hämtar sändningsuppgifter…");
        siteView.setVisibility(View.INVISIBLE);
        siteView.getLayoutParams().height = 1;
        siteView.loadUrl(SITE + "/");
    }

    private void requestIngest() {
        siteView.evaluateJavascript(
            "(function(){fetch('/api/studio/ingest',{credentials:'include',headers:{Accept:'application/json'}})"
                + ".then(function(r){return r.text().then(function(t){IRLGamers.onIngest(JSON.stringify({status:r.status,body:t}));});})"
                + ".catch(function(){IRLGamers.onIngest(JSON.stringify({status:0,body:''}));});})();",
            null);
    }

    private void applyIngestResponse(int status, String body) {
        if (status == 0) {
            statusText.setText("Sajten kunde inte nås. Kontrollera nätverket och försök igen.");
            return;
        }
        String trimmed = body == null ? "" : body.trim();
        if (trimmed.startsWith("<") || trimmed.toLowerCase(Locale.US).contains("just a moment")) {
            showChallenge();
            statusText.setText("Sajten kräver en extra kontroll. Slutför den och försök igen.");
            return;
        }
        JSONObject json;
        try {
            json = trimmed.isEmpty() ? new JSONObject() : new JSONObject(trimmed);
        } catch (Exception error) {
            statusText.setText("Sändningsuppgifterna kunde inte läsas. Försök igen.");
            return;
        }
        if (status >= 400) {
            statusText.setText(json.optString("error", "Kunde inte hämta sändningsuppgifter."));
            return;
        }
        applyIngest(json);
    }

    private void showChallenge() {
        siteView.setVisibility(View.VISIBLE);
        siteView.getLayoutParams().height = 480;
        siteView.requestLayout();
        ingestRequested = false;
    }

    private void applyIngest(JSONObject json) {
        publishUrl = normalizePublishUrl(json);
        if (publishUrl == null) {
            statusText.setText("Streamingnyckeln är inte tillgänglig.");
            return;
        }
        siteView.setVisibility(View.INVISIBLE);
        siteView.getLayoutParams().height = 1;
        titleInput.setText(json.optString("title", ""));
        JSONArray categories = json.optJSONArray("categories");
        List<String> names = new ArrayList<>();
        categoryIds.clear();
        names.add("Ingen kategori");
        categoryIds.add("");
        int selected = 0;
        String current = json.optString("categoryId", "");
        if (categories != null) {
            for (int i = 0; i < categories.length(); i++) {
                JSONObject category = categories.optJSONObject(i);
                if (category == null) {
                    continue;
                }
                categoryIds.add(category.optString("id"));
                names.add(category.optString("name"));
                if (category.optString("id").equals(current)) {
                    selected = categoryIds.size() - 1;
                }
            }
        }
        ArrayAdapter<String> adapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, names);
        categorySpinner.setAdapter(adapter);
        categorySpinner.setSelection(selected);
        statusText.setText("Klar att sända. Nyckeln visas inte i appen.");
    }

    private String normalizePublishUrl(JSONObject json) {
        String publish = json.optString("publishUrl", "").trim();
        String server = json.optString("serverUrl", "").trim().replaceAll("/$", "");
        String key = json.optString("streamKey", "").trim();
        if (publish.isEmpty() && !server.isEmpty() && !key.isEmpty()) {
            publish = server + "/" + key;
        }
        if (publish.isEmpty()) {
            return null;
        }
        // RootEncoder needs rtmps://host:1936/live/<id>?token=... so the app name is "live".
        if (!publish.contains("/live/")) {
            publish = publish.replaceFirst("(rtmps?://[^/]+)/", "$1/live/");
        }
        return publish;
    }

    private void saveChannel() {
        try {
            JSONObject body = new JSONObject();
            body.put("title", titleInput.getText().toString());
            int index = categorySpinner.getSelectedItemPosition();
            String categoryId = index >= 0 && index < categoryIds.size() ? categoryIds.get(index) : "";
            body.put("categoryId", categoryId);
            String payload = JSONObject.quote(body.toString());
            siteView.evaluateJavascript(
                "(function(){fetch('/api/studio/ingest',{method:'POST',credentials:'include',"
                    + "headers:{'Content-Type':'application/json',Accept:'application/json'},body:" + payload + "})"
                    + ".catch(function(){});})();",
                null);
        } catch (Exception ignored) {
            // The stream can still start if the title was not saved.
        }
    }

    private void watchNetwork() {
        ConnectivityManager manager = getSystemService(ConnectivityManager.class);
        networkCallback = new ConnectivityManager.NetworkCallback() {
            @Override
            public void onAvailable(Network network) {
                handler.post(() -> {
                    if (wantLive && camera != null && !camera.isStreaming()) {
                        statusText.setText("Nätverket är tillbaka. Återansluter…");
                        beginStream();
                    }
                });
            }
        };
        manager.registerDefaultNetworkCallback(networkCallback);
    }

    private String swedishConnectError(String reason) {
        String lower = reason == null ? "" : reason.toLowerCase(Locale.US);
        if (lower.contains("auth") || lower.contains("unauthorized") || lower.contains("forbidden")
            || lower.contains("badname") || lower.contains("rejected") || lower.contains("401")
            || lower.contains("403")) {
            return "Streamnyckeln godkändes inte av mediaservern.";
        }
        if (lower.contains("malformed")) {
            return "Sändningsadressen är felaktig.";
        }
        if (lower.contains("timeout") || lower.contains("unreachable") || lower.contains("failed to connect")
            || lower.contains("handshake") || lower.contains("no response") || lower.contains("connection")
            || lower.contains("unable to resolve") || lower.contains("network")) {
            return "Mediaservern kunde inte nås. Kontrollera nätverket och försök igen.";
        }
        return "Sändningen kunde inte starta. Mediaservern svarade inte som väntat.";
    }

    private boolean isAuthFailure(String reason) {
        String lower = reason == null ? "" : reason.toLowerCase(Locale.US);
        return lower.contains("auth") || lower.contains("unauthorized") || lower.contains("forbidden")
            || lower.contains("badname") || lower.contains("rejected") || lower.contains("401")
            || lower.contains("403");
    }

    @Override
    public void onConnectionStarted(String url) {
        runOnUiThread(() -> statusText.setText("Ansluter…"));
    }

    @Override
    public void onConnectionSuccess() {
        runOnUiThread(() -> {
            statusText.setText("Du är live.");
            liveStartedAt = SystemClock.elapsedRealtime();
            handler.removeCallbacks(tick);
            handler.post(tick);
        });
    }

    @Override
    public void onConnectionFailed(String reason) {
        runOnUiThread(() -> {
            if (wantLive && !isAuthFailure(reason) && camera.getStreamClient().reTry(5000, reason, null)) {
                statusText.setText("Återansluter…");
                return;
            }
            failLive(swedishConnectError(reason));
        });
    }

    @Override
    public void onNewBitrate(long bitrate) {
    }

    @Override
    public void onDisconnect() {
        runOnUiThread(() -> {
            if (wantLive) {
                statusText.setText("Anslutningen bröts. Väntar på nätverk…");
                liveStartedAt = 0;
            }
        });
    }

    @Override
    public void onAuthError() {
        runOnUiThread(() -> failLive("Streamnyckeln godkändes inte av mediaservern."));
    }

    @Override
    public void onAuthSuccess() {
    }

    @Override
    protected void onDestroy() {
        wantLive = false;
        handler.removeCallbacks(tick);
        if (camera != null) {
            if (camera.isStreaming()) {
                camera.stopStream();
            }
            camera.stopPreview();
        }
        if (siteView != null) {
            siteView.destroy();
        }
        stopForegroundStream();
        if (networkCallback != null) {
            getSystemService(ConnectivityManager.class).unregisterNetworkCallback(networkCallback);
        }
        super.onDestroy();
    }

    private final class SiteBridge {
        @JavascriptInterface
        public void onIngest(String payload) {
            runOnUiThread(() -> {
                try {
                    JSONObject json = new JSONObject(payload);
                    applyIngestResponse(json.optInt("status", 0), json.optString("body", ""));
                } catch (Exception error) {
                    statusText.setText("Sändningsuppgifterna kunde inte läsas. Försök igen.");
                }
            });
        }
    }
}
