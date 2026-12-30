package se.irlgamers.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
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

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public class GoLiveActivity extends Activity implements ConnectChecker {
    private static final String SITE = "https://www.irlgamers.se";
    private static final int PERMISSION_REQUEST = 41;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private OpenGlView preview;
    private RtmpCamera2 camera;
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
        root.addView(preview, new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        titleInput = field("Titel");
        root.addView(titleInput);

        categorySpinner = new Spinner(this);
        root.addView(categorySpinner);

        statusText = label("Logga in på sajten och skapa en kanal innan du går live.");
        root.addView(statusText);
        timerText = label("00:00:00");
        timerText.setTextSize(22);
        timerText.setGravity(Gravity.CENTER);
        root.addView(timerText);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        Button switchButton = action("Byt kamera");
        switchButton.setOnClickListener(view -> camera.switchCamera());
        muteButton = action("Stäng av mikrofon");
        muteButton.setOnClickListener(view -> toggleMute());
        row.addView(switchButton, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        row.addView(muteButton, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(row);

        startButton = action("Starta sändning");
        startButton.setBackgroundColor(Color.parseColor("#2f7bff"));
        startButton.setOnClickListener(view -> toggleLive());
        root.addView(startButton);
        setContentView(root);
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
            startPreview();
            return;
        }
        new AlertDialog.Builder(this)
            .setTitle(R.string.permission_title)
            .setMessage(getString(R.string.camera_reason) + "\n\n" + getString(R.string.mic_reason))
            .setPositiveButton(R.string.permission_continue, (dialog, which) -> requestPermissions(
                new String[] { Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO },
                PERMISSION_REQUEST))
            .setCancelable(false)
            .show();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != PERMISSION_REQUEST) {
            return;
        }
        boolean granted = grantResults.length == 2
            && grantResults[0] == PackageManager.PERMISSION_GRANTED
            && grantResults[1] == PackageManager.PERMISSION_GRANTED;
        if (!granted) {
            statusText.setText(R.string.permission_denied);
            return;
        }
        startPreview();
    }

    private void startPreview() {
        if (!camera.isOnPreview()) {
            camera.startPreview();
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
            return;
        }
        saveChannel();
        wantLive = true;
        startButton.setText("Stoppa sändning");
        statusText.setText("Ansluter…");
        beginStream();
    }

    private void beginStream() {
        if (!camera.isStreaming()) {
            if (!camera.prepareAudio() || !camera.prepareVideo(1280, 720, 30, 2500 * 1024, 2, 90)) {
                statusText.setText("Kameran eller mikrofonen kunde inte startas.");
                wantLive = false;
                startButton.setText("Starta sändning");
                return;
            }
            if (muted) {
                camera.disableAudio();
            }
            camera.startStream(publishUrl);
        }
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
        startPreview();
    }

    private void loadIngest() {
        new Thread(() -> {
            try {
                JSONObject json = request("GET", SITE + "/api/studio/ingest", null);
                runOnUiThread(() -> applyIngest(json));
            } catch (Exception error) {
                runOnUiThread(() -> statusText.setText(error.getMessage()));
            }
        }).start();
    }

    private void applyIngest(JSONObject json) {
        publishUrl = json.optString("publishUrl", null);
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

    private void saveChannel() {
        new Thread(() -> {
            try {
                JSONObject body = new JSONObject();
                body.put("title", titleInput.getText().toString());
                int index = categorySpinner.getSelectedItemPosition();
                String categoryId = index >= 0 && index < categoryIds.size() ? categoryIds.get(index) : "";
                body.put("categoryId", categoryId);
                request("POST", SITE + "/api/studio/ingest", body.toString());
            } catch (Exception ignored) {
                // The stream can still start if the title was not saved.
            }
        }).start();
    }

    private JSONObject request(String method, String url, String body) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setRequestMethod(method);
        connection.setRequestProperty("Accept", "application/json");
        String cookie = CookieManager.getInstance().getCookie(SITE);
        if (cookie != null) {
            connection.setRequestProperty("Cookie", cookie);
        }
        if (body != null) {
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            try (OutputStream output = connection.getOutputStream()) {
                output.write(body.getBytes(StandardCharsets.UTF_8));
            }
        }
        int status = connection.getResponseCode();
        InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
        String text = readAll(stream);
        JSONObject json = text.isEmpty() ? new JSONObject() : new JSONObject(text);
        if (status >= 400) {
            throw new Exception(json.optString("error", "Kunde inte hämta sändningsuppgifter."));
        }
        return json;
    }

    private String readAll(InputStream stream) throws Exception {
        if (stream == null) {
            return "";
        }
        StringBuilder builder = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                builder.append(line);
            }
        }
        return builder.toString();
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
            if (wantLive && camera.getStreamClient().reTry(5000, reason, null)) {
                statusText.setText("Återansluter…");
                return;
            }
            statusText.setText("Sändningen kunde inte starta.");
            wantLive = false;
            startButton.setText("Starta sändning");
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
        runOnUiThread(() -> statusText.setText("Streamnyckeln godkändes inte."));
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
        if (networkCallback != null) {
            getSystemService(ConnectivityManager.class).unregisterNetworkCallback(networkCallback);
        }
        super.onDestroy();
    }
}
