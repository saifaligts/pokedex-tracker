package dev.dex.tracker;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.app.AlertDialog;
import android.net.Uri;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private static final int FILE_LIMIT = 16 * 1024 * 1024;
    private String pending;
    private boolean ready;
    private String queuedImport;
    private VideoScan activeScan;
    private AlertDialog scanDialog;
    private static final int MEDIA = 3;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        pending = (String) getLastNonConfigurationInstance();
        web = new WebView(this);
        web.setOnApplyWindowInsetsListener((v,i) -> {
            v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(),
                         i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
            return i;
        });
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                ready = true;
                if (queuedImport != null) deliverImport(queuedImport);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;
            }
        });
        web.addJavascriptInterface(new Documents(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    public class Documents {
        @JavascriptInterface public void updateProgress(int caught, int seen, int total) {
            ProgressWidget.publish(getApplicationContext(), caught, seen, total);
        }
        @JavascriptInterface public void pinProgressWidget() {
            runOnUiThread(() -> {
                AppWidgetManager manager = AppWidgetManager.getInstance(MainActivity.this);
                ComponentName provider = new ComponentName(MainActivity.this, ProgressWidget.class);
                if (manager.isRequestPinAppWidgetSupported()
                        && manager.requestPinAppWidget(provider, null, null)) return;
                message(getString(R.string.widget_manual));
            });
        }
        @JavascriptInterface public void scanMedia() {
            runOnUiThread(() -> {
                if (activeScan == null)
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE)
                            .putExtra(Intent.EXTRA_LOCAL_ONLY, true).setType("*/*")
                            .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"video/*", "image/*"}), MEDIA);
                else message("Waiting for the previous scan to stop.");
            });
        }
        @JavascriptInterface public void pick() {
            runOnUiThread(() -> startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true).setType("*/*"), 1));
        }
        @JavascriptInterface public void exportBackup(String text, String format) {
            runOnUiThread(() -> {
                boolean csv = "csv".equals(format);
                pending = text;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true)
                        .setType(csv ? "text/csv" : "application/json")
                        .putExtra(Intent.EXTRA_TITLE, csv ? "DexBackup.csv" : "DexBackup.json"), 2);
            });
        }
    }

    // Keep large exports out of the saved-state Binder transaction during rotation.
    @Override public Object onRetainNonConfigurationInstance() { return pending; }

    private void deliverImport(String quoted) {
        if (isDestroyed() || isFinishing()) return;
        if (!ready) { queuedImport = quoted; return; }
        queuedImport = null;
        web.evaluateJavascript("importText("+quoted+")",null);
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code,result,data);
        final String backup = pending;
        if (code == 2) pending = null;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        if (code == MEDIA) {
            scan(data.getData());
            return;
        }
        new Thread(() -> {
            try {
                if (code == 1) {
                    try (InputStream in = getContentResolver().openInputStream(data.getData())) {
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int n;
                        while ((n=in.read(buf)) != -1) {
                            if (out.size()+n > FILE_LIMIT) {
                                message("File exceeds 16 MiB. No changes saved.");
                                return;
                            }
                            out.write(buf,0,n);
                        }
                        String text = StandardCharsets.UTF_8.newDecoder()
                                .decode(java.nio.ByteBuffer.wrap(out.toByteArray())).toString();
                        String arg = JSONObject.quote(text);
                        web.post(() -> deliverImport(arg));
                    }
                } else if (code == 2 && backup != null) {
                    try (OutputStream out = getContentResolver().openOutputStream(data.getData(),"wt")) {
                        out.write(backup.getBytes(StandardCharsets.UTF_8));
                    }
                    message("Backup saved");
                } else message("Export interrupted. Please choose Backup again.");
            } catch (Exception e) { message(code == 1 ? "Cannot read file. Choose UTF-8 JSON or CSV." : "Backup failed. Keep your previous backup."); }
        }).start();
    }
    private void scan(Uri uri) {
        if (activeScan != null) return;
        VideoScan job = new VideoScan();
        activeScan = job;
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("Offline scan")
                .setMessage("Reading local file…")
                .setNegativeButton("Cancel", (d, which) -> job.cancelled = true)
                .setOnCancelListener(d -> job.cancelled = true).show();
        scanDialog = dialog;
        new Thread(() -> {
            JSONObject output;
            try {
                output = job.run(getApplicationContext(), uri, progress -> runOnUiThread(() -> {
                    if (!job.cancelled && activeScan == job) dialog.setMessage(progress);
                }));
            } catch (Exception e) {
                output = null;
            }
            JSONObject report = output;
            runOnUiThread(() -> {
                activeScan = null;
                scanDialog = null;
                if (isDestroyed() || isFinishing()) return;
                dialog.dismiss();
                if (job.cancelled) return;
                if (report == null) message("Could not scan. Try a portrait screenshot or MP4 up to 9 MP per frame.");
                else web.evaluateJavascript("reviewScan(" + report + ")", null);
            });
        }, "dex-scan").start();
    }

    @Override protected void onDestroy() {
        if (activeScan != null) activeScan.cancelled = true;
        if (scanDialog != null) scanDialog.dismiss();
        super.onDestroy();
    }

    private void message(String text) {
        runOnUiThread(() -> Toast.makeText(this,text,Toast.LENGTH_LONG).show());
    }
}
