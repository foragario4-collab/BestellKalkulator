package at.agar.bestellkalkulator;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.provider.Settings;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;

public class MainActivity extends Activity {

    private WebView web;
    private FrameLayout root;
    private float density = 1f;
    private int navBottomPx = 0;
    private boolean pageReady = false;

    /* Sendungsstatus ohne Schlüssel: DHL-Seite unsichtbar im Hintergrund öffnen */
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ArrayDeque<String> trkQueue = new ArrayDeque<>();
    private WebView trkWeb;
    private String trkId;
    private int trkStage;
    private Runnable trkTimeout;
    private static MainActivity instance;
    private volatile boolean downloading = false;

    /* PDF-Auswahl für neue Kataloge */
    private static final int REQ_FILE = 4711;
    private ValueCallback<Uri[]> fileCb;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        density = getResources().getDisplayMetrics().density;
        instance = this;

        root = new FrameLayout(this);
        root.setBackgroundColor(bgColor());
        web = new WebView(this);
        web.setBackgroundColor(bgColor());
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        setupEdgeToEdge();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(true);

        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                String scheme = u.getScheme();
                if ("file".equals(scheme)) return false;
                openExternal(u.toString());
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                pushInsetsToJs();
                pushDarkToJs();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/pdf");
                try {
                    startActivityForResult(i, REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    try {
                        Intent g = new Intent(Intent.ACTION_GET_CONTENT);
                        g.addCategory(Intent.CATEGORY_OPENABLE);
                        g.setType("application/pdf");
                        startActivityForResult(Intent.createChooser(g, "PDF wählen"), REQ_FILE);
                    } catch (Exception e2) {
                        fileCb = null;
                        cb.onReceiveValue(null);
                        Toast.makeText(MainActivity.this, "Keine App zum Auswählen von Dateien gefunden", Toast.LENGTH_LONG).show();
                    }
                }
                return true;
            }
        });
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            Uri[] res = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) res = new Uri[]{data.getData()};
            if (fileCb != null) fileCb.onReceiveValue(res);
            fileCb = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    /* ---------- Darstellung ---------- */

    private boolean isDark() {
        int mode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    private int bgColor() {
        return isDark() ? Color.BLACK : Color.rgb(0xF2, 0xF2, 0xF7);
    }

    @SuppressWarnings("deprecation")
    private void setupEdgeToEdge() {
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            w.setStatusBarContrastEnforced(false);
            w.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
        } else {
            root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        applyBarAppearance();

        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int top, bottom, left, right, ime;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets im = insets.getInsets(WindowInsets.Type.ime());
                top = bars.top; bottom = bars.bottom; left = bars.left; right = bars.right; ime = im.bottom;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
                left = insets.getSystemWindowInsetLeft();
                right = insets.getSystemWindowInsetRight();
                // Vor Android 11 enthält bottom bei offener Tastatur deren Höhe
                ime = bottom > (int) (100 * density) ? bottom : 0;
                if (ime > 0) bottom = 0;
            }
            if (ime > 0) {
                // Tastatur offen: WebView endet über der Tastatur, keine Leiste-Reserve nötig
                web.setPadding(0, 0, 0, 0);
                root.setPadding(left, top, right, ime);
                navBottomPx = 0;
            } else {
                // Unten zeichnet die Seite selbst hinter die Gestenleiste (Apple-Look)
                root.setPadding(left, top, right, 0);
                navBottomPx = bottom;
            }
            pushInsetsToJs();
            if (Build.VERSION.SDK_INT >= 30) return WindowInsets.CONSUMED;
            return insets.consumeSystemWindowInsets();
        });
    }

    @SuppressWarnings("deprecation")
    private void applyBarAppearance() {
        boolean dark = isDark();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(dark ? 0 : mask, mask);
            }
        } else {
            int flags = root.getSystemUiVisibility();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            flags = dark ? (flags & ~light) : (flags | light);
            root.setSystemUiVisibility(flags);
        }
    }

    private void pushInsetsToJs() {
        if (!pageReady || web == null) return;
        float cssPx = navBottomPx / density;
        web.evaluateJavascript("document.documentElement.style.setProperty('--nb','" + cssPx + "px')", null);
    }

    private void pushDarkToJs() {
        if (!pageReady || web == null) return;
        web.evaluateJavascript("window.setDark&&window.setDark(" + isDark() + ")", null);
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        root.setBackgroundColor(bgColor());
        web.setBackgroundColor(bgColor());
        getWindow().getDecorView().setBackgroundColor(bgColor());
        applyBarAppearance();
        pushDarkToJs();
        root.requestApplyInsets();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pageReady && web != null) web.evaluateJavascript("window.onResume&&window.onResume()", null);
    }

    @Override
    protected void onPause() {
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        trkQueue.clear();
        trackWebCleanup();
        if (instance == this) instance = null;
        super.onDestroy();
    }

    private void js(final String code) {
        runOnUiThread(() -> { if (web != null && pageReady) web.evaluateJavascript(code, null); });
    }

    /* ---------- In-App-Update ---------- */

    static void notifyUpdateFailed() {
        MainActivity a = instance;
        if (a != null) {
            a.downloading = false;
            a.js("window.onUpdateError&&window.onUpdateError('Installation abgebrochen')");
        }
    }

    private void checkUpdate(final boolean manual) {
        new Thread(() -> {
            try {
                JSONObject j = new JSONObject(httpGet("https://api.github.com/repos/" + BuildConfig.UPDATE_REPO + "/releases/latest"));
                String tag = j.optString("tag_name", "");
                int latest = 0;
                String digits = tag.replaceAll("[^0-9]", "");
                if (!digits.isEmpty() && digits.length() < 9) latest = Integer.parseInt(digits);
                String apk = "";
                JSONArray assets = j.optJSONArray("assets");
                if (assets != null) {
                    for (int i = 0; i < assets.length(); i++) {
                        JSONObject as = assets.getJSONObject(i);
                        if (as.optString("name", "").toLowerCase().endsWith(".apk")) {
                            apk = as.optString("browser_download_url", "");
                            break;
                        }
                    }
                }
                String notes = j.optString("body", "");
                if ("null".equals(notes)) notes = "";
                js("window.onUpdateInfo&&window.onUpdateInfo(" + latest + "," + JSONObject.quote(apk) + ","
                        + JSONObject.quote(notes) + "," + BuildConfig.VERSION_CODE + "," + manual + ")");
            } catch (Exception e) {
                js("window.onUpdateInfo&&window.onUpdateInfo(-1,'',''," + BuildConfig.VERSION_CODE + "," + manual + ")");
            }
        }).start();
    }

    private void installUpdate(final String url) {
        if (downloading) return;
        if (!getPackageManager().canRequestPackageInstalls()) {
            js("window.onUpdateNeedsPermission&&window.onUpdateNeedsPermission()");
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } catch (Exception e) {
                    Toast.makeText(this, "Bitte in den Einstellungen 'Unbekannte Apps installieren' erlauben", Toast.LENGTH_LONG).show();
                }
            });
            return;
        }
        downloading = true;
        new Thread(() -> {
            File apk = new File(getCacheDir(), "update.apk");
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                c.setInstanceFollowRedirects(true);
                c.setRequestProperty("User-Agent", "BestellKalkulator/1.0");
                c.setRequestProperty("Accept", "application/octet-stream");
                int code = c.getResponseCode();
                if (code < 200 || code >= 300) throw new Exception("HTTP " + code);
                long total = c.getContentLength();
                long done = 0;
                int lastPct = -1;
                try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[32768];
                    int r;
                    while ((r = in.read(buf)) > 0) {
                        out.write(buf, 0, r);
                        done += r;
                        if (total > 0) {
                            int pct = (int) (done * 100 / total);
                            if (pct != lastPct && pct % 2 == 0) {
                                lastPct = pct;
                                js("window.onUpdateProgress&&window.onUpdateProgress(" + pct + ")");
                            }
                        }
                    }
                }
                js("window.onUpdateProgress&&window.onUpdateProgress(100)");
                installApk(apk);
            } catch (Exception e) {
                downloading = false;
                js("window.onUpdateError&&window.onUpdateError(" + JSONObject.quote("Download fehlgeschlagen") + ")");
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    private void installApk(File apk) throws Exception {
        PackageInstaller pi = getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(getPackageName());
        if (Build.VERSION.SDK_INT >= 31) {
            params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        }
        int sessionId = pi.createSession(params);
        PackageInstaller.Session session = pi.openSession(sessionId);
        try {
            try (OutputStream out = session.openWrite("base.apk", 0, apk.length());
                 InputStream in = new FileInputStream(apk)) {
                byte[] buf = new byte[65536];
                int r;
                while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
                session.fsync(out);
            }
            Intent intent = new Intent(this, UpdateReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pending = PendingIntent.getBroadcast(this, sessionId, intent, flags);
            session.commit(pending.getIntentSender());
            js("window.onUpdateInstalling&&window.onUpdateInstalling()");
        } catch (Exception e) {
            try { session.abandon(); } catch (Exception ignored) { }
            throw e;
        } finally {
            session.close();
            downloading = false;
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web == null || !pageReady) { super.onBackPressed(); return; }
        web.evaluateJavascript("(window.appBack&&window.appBack())?'1':'0'", value -> {
            if (value == null || !value.contains("1")) finish();
        });
    }

    private void openExternal(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Kein Browser gefunden", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(this, "Link konnte nicht geöffnet werden", Toast.LENGTH_SHORT).show();
        }
    }

    private static final String JS_COM =
        "(function(){var id=%s;" +
        "fetch('/utapi?trackingNumber='+encodeURIComponent(id)+'&language=de&source=tt&inputsource=marketingstage&requesterCountryCode=AT',{credentials:'include',headers:{'Accept':'application/json'}})" +
        ".then(function(r){return r.text().then(function(t){TrkBridge.done(r.status,t,'com');});})" +
        ".catch(function(e){TrkBridge.done(-1,''+e,'com');});})();";
    private static final String JS_DE =
        "(function(){var id=%s;" +
        "fetch('/int-verfolgen/data/search?piececode='+encodeURIComponent(id)+'&language=de',{credentials:'include',headers:{'Accept':'application/json'}})" +
        ".then(function(r){return r.text().then(function(t){TrkBridge.done(r.status,t,'de');});})" +
        ".catch(function(e){TrkBridge.done(-1,''+e,'de');});})();";

    private void trackWebEnqueue(String id) {
        if (id == null || id.isEmpty()) return;
        if (id.equals(trkId) || trkQueue.contains(id)) return;
        trkQueue.add(id);
        if (trkId == null) trackWebNext();
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    private void trackWebNext() {
        trackWebCleanup();
        trkId = trkQueue.poll();
        if (trkId == null) return;
        trkStage = 0;
        trkWeb = new WebView(this);
        WebSettings s = trkWeb.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        String ua = s.getUserAgentString();
        if (ua != null) s.setUserAgentString(ua.replace("; wv", "").replace("Version/4.0 ", ""));
        trkWeb.setAlpha(0.01f);
        root.addView(trkWeb, 0, new FrameLayout.LayoutParams(4, 4));
        final String id = trkId;
        trkWeb.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void done(int code, String body, String src) {
                ui.post(() -> trackWebResult(id, code, body, src));
            }
        }, "TrkBridge");
        trkWeb.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return false; }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (!id.equals(trkId) || url == null) return;
                if (trkStage == 0 && url.contains("dhl.com")) {
                    trkStage = 1;
                    ui.postDelayed(() -> { if (id.equals(trkId) && trkWeb != null) trkWeb.evaluateJavascript(String.format(JS_COM, JSONObject.quote(id)), null); }, 1500);
                } else if (trkStage == 2 && url.contains("dhl.de")) {
                    trkStage = 3;
                    ui.postDelayed(() -> { if (id.equals(trkId) && trkWeb != null) trkWeb.evaluateJavascript(String.format(JS_DE, JSONObject.quote(id)), null); }, 1500);
                }
            }
        });
        trkTimeout = () -> { if (id.equals(trkId)) trackWebResult(id, -3, "", "timeout"); };
        ui.postDelayed(trkTimeout, 40000);
        trkWeb.loadUrl("https://www.dhl.com/at-de/home/tracking/tracking-parcel.html?submit=1&tracking-id=" + Uri.encode(id));
    }

    private void trackWebResult(String id, int code, String body, String src) {
        if (!id.equals(trkId)) return;
        boolean json = body != null && body.trim().startsWith("{");
        if ("com".equals(src)) {
            if (code == 200 && json && body.contains("shipments")) { deliverTrack(id, 200, body, "com"); trackWebNext(); return; }
            // zweiter Versuch: dhl.de
            trkStage = 2;
            if (trkWeb != null) trkWeb.loadUrl("https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=" + Uri.encode(id));
            return;
        }
        if ("de".equals(src) && code == 200 && json) { deliverTrack(id, 200, body, "de"); trackWebNext(); return; }
        deliverTrack(id, code == 404 ? 404 : -3, "", src);
        trackWebNext();
    }

    private void deliverTrack(String id, int code, String body, String src) {
        if (web == null || !pageReady) return;
        web.evaluateJavascript("window.onTrack&&window.onTrack(" + JSONObject.quote(id) + "," + code + "," + JSONObject.quote(body == null ? "" : body) + "," + JSONObject.quote(src) + ")", null);
    }

    private void trackWebCleanup() {
        if (trkTimeout != null) { ui.removeCallbacks(trkTimeout); trkTimeout = null; }
        if (trkWeb != null) {
            try {
                root.removeView(trkWeb);
                trkWeb.stopLoading();
                trkWeb.removeJavascriptInterface("TrkBridge");
                trkWeb.destroy();
            } catch (Exception ignored) { }
            trkWeb = null;
        }
        trkId = null;
    }

    /* ---------- Speicher ---------- */

    private File dataFile() { return new File(getFilesDir(), "data.json"); }

    private synchronized String readData() {
        File f = dataFile();
        if (!f.exists()) return "";
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[(int) f.length()];
            int off = 0;
            while (off < buf.length) {
                int r = in.read(buf, off, buf.length - off);
                if (r < 0) break;
                off += r;
            }
            return new String(buf, 0, off, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        }
    }

    private synchronized void writeData(String json) {
        File tmp = new File(getFilesDir(), "data.json.tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(json.getBytes(StandardCharsets.UTF_8));
            out.getFD().sync();
        } catch (Exception e) {
            return;
        }
        File f = dataFile();
        if (!tmp.renameTo(f)) {
            f.delete();
            tmp.renameTo(f);
        }
    }

    /* ---------- Wechselkurs ---------- */

    private static String httpGet(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        c.setInstanceFollowRedirects(true);
        c.setRequestProperty("Accept", "application/json");
        c.setRequestProperty("User-Agent", "BestellKalkulator/1.0");
        try {
            int code = c.getResponseCode();
            if (code < 200 || code >= 300) throw new Exception("HTTP " + code);
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
            }
            return sb.toString();
        } finally {
            c.disconnect();
        }
    }

    private void loadRate() {
        new Thread(() -> {
            double rate = 0;
            String date = "";
            String src = "";
            try {
                JSONObject j = new JSONObject(httpGet("https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR"));
                rate = j.getJSONObject("rates").getDouble("EUR");
                date = j.optString("date", "");
                src = "EZB";
            } catch (Exception ignored) { }
            if (rate <= 0) {
                try {
                    JSONObject j = new JSONObject(httpGet("https://api.frankfurter.app/latest?from=USD&to=EUR"));
                    rate = j.getJSONObject("rates").getDouble("EUR");
                    date = j.optString("date", "");
                    src = "EZB";
                } catch (Exception ignored) { }
            }
            if (rate <= 0) {
                try {
                    JSONObject j = new JSONObject(httpGet("https://open.er-api.com/v6/latest/USD"));
                    rate = j.getJSONObject("rates").getDouble("EUR");
                    date = "";
                    src = "ER-API";
                } catch (Exception ignored) { }
            }
            final String js = "window.onRate&&window.onRate(" + rate + ",'" + date.replaceAll("[^0-9\\-]", "") + "','" + src + "')";
            runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
        }).start();
    }

    /* ---------- Brücke zu JavaScript ---------- */

    private class Bridge {
        @JavascriptInterface
        public String load() { return readData(); }

        @JavascriptInterface
        public void save(String json) { if (json != null) writeData(json); }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Bestellung", text));
            });
        }

        @JavascriptInterface
        public String paste() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm == null || !cm.hasPrimaryClip()) return "";
                ClipData cd = cm.getPrimaryClip();
                if (cd == null || cd.getItemCount() == 0) return "";
                CharSequence t = cd.getItemAt(0).coerceToText(MainActivity.this);
                return t == null ? "" : t.toString();
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(i, "Teilen"));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Teilen nicht möglich", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void openUrl(String url) { runOnUiThread(() -> openExternal(url)); }

        @JavascriptInterface
        public void fetchRate() { loadRate(); }

        @JavascriptInterface
        public int buildNumber() { return BuildConfig.VERSION_CODE; }

        @JavascriptInterface
        public void trackWeb(final String id) { ui.post(() -> trackWebEnqueue(id)); }

        @JavascriptInterface
        public void trackDhl(final String id, final String key) {
            new Thread(() -> {
                int code = -1;
                String body = "";
                HttpURLConnection c = null;
                try {
                    String u = "https://api-eu.dhl.com/track/shipments?trackingNumber=" + URLEncoder.encode(id, "UTF-8") + "&language=de";
                    c = (HttpURLConnection) new URL(u).openConnection();
                    c.setConnectTimeout(10000);
                    c.setReadTimeout(15000);
                    c.setRequestProperty("Accept", "application/json");
                    c.setRequestProperty("DHL-API-Key", key == null ? "" : key);
                    c.setRequestProperty("User-Agent", "BestellKalkulator/1.0");
                    code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (in != null) {
                        StringBuilder sb = new StringBuilder();
                        try (BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                            String line;
                            while ((line = br.readLine()) != null) sb.append(line);
                        }
                        body = sb.toString();
                    }
                } catch (Exception e) {
                    code = -1;
                } finally {
                    if (c != null) c.disconnect();
                }
                js("window.onTrack&&window.onTrack(" + JSONObject.quote(id) + "," + code + "," + JSONObject.quote(body) + ")");
            }).start();
        }

        @JavascriptInterface
        public void checkUpdate(boolean manual) { MainActivity.this.checkUpdate(manual); }

        @JavascriptInterface
        public void installUpdate(String url) { MainActivity.this.installUpdate(url); }

        @JavascriptInterface
        public String version() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }
    }
}
