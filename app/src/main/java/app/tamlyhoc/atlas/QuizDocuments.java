package app.tamlyhoc.atlas;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

final class QuizDocuments {
    static final int OPEN = 21;
    static final int CREATE = 22;
    private static final int MAX_BYTES = 8 * 1024 * 1024;
    private static final int MAX_FILES = 12;
    private static final int CHUNK = 24 * 1024;
    private static final String PREFIX = "quiz-export-";

    interface Host {
        void script(String javascript);
        void toast(String vi, String ru);
    }

    private final Activity activity;
    private final Host host;
    private String importToken;
    private File staged;
    private File exporting;
    private String exportName;
    private int stagedBytes;

    QuizDocuments(Activity activity, Host host, Bundle state) {
        this.activity = activity;
        this.host = host;
        if (state != null) {
            importToken = state.getString("quizImportToken");
            String file = state.getString("quizExportFile");
            if (file != null && file.matches(PREFIX + "[0-9]+\\.json")) {
                exporting = new File(activity.getCacheDir(), file);
            }
        }
        // Keep a pending save across Activity recreation and collect abandoned temporary files.
        File[] files = activity.getCacheDir().listFiles((dir, name) -> name.startsWith(PREFIX));
        if (files != null) for (File file : files) {
            if (!file.equals(exporting) && file.lastModified() < System.currentTimeMillis() - 86_400_000L) file.delete();
        }
    }

    synchronized void save(Bundle state) {
        state.putString("quizImportToken", importToken);
        if (exporting != null) state.putString("quizExportFile", exporting.getName());
    }

    @SuppressWarnings("deprecation")
    void pick(String token) {
        if (token == null || !token.matches("[a-f0-9]{32}") || importToken != null) return;
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .setType("*/*")
                .addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        importToken = token;
        try {
            activity.startActivityForResult(intent, OPEN);
        } catch (RuntimeException error) {
            importToken = null;
            deliver(token, -1, "", "", true, true);
        }
    }

    synchronized boolean begin(String name) {
        if (name == null || !name.matches("[a-z0-9-]{1,120}\\.json") || exporting != null) return false;
        clearStage();
        try {
            staged = File.createTempFile(PREFIX, ".json", activity.getCacheDir());
            exportName = name;
            return true;
        } catch (IOException error) {
            return false;
        }
    }

    synchronized boolean append(String part) {
        if (staged == null || part == null || part.length() > 32768) return false;
        byte[] bytes = part.getBytes(StandardCharsets.UTF_8);
        if (stagedBytes + bytes.length <= MAX_BYTES) {
            try (FileOutputStream stream = new FileOutputStream(staged, true)) {
                stream.write(bytes);
                stagedBytes += bytes.length;
                return true;
            } catch (IOException ignored) {
                // Incomplete data never reaches the picker.
            }
        }
        clearStage();
        return false;
    }

    @SuppressWarnings("deprecation")
    synchronized void finish() {
        if (staged == null || exporting != null || stagedBytes == 0) return;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .setType("application/json")
                .addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_TITLE, exportName);
        exporting = staged;
        staged = null;
        stagedBytes = 0;
        try {
            activity.startActivityForResult(intent, CREATE);
        } catch (RuntimeException error) {
            exporting.delete();
            exporting = null;
            exportError();
        }
    }

    void result(int request, int code, Intent intent) {
        if (request == OPEN) {
            String token = importToken;
            importToken = null;
            if (token == null) return;
            if (code != Activity.RESULT_OK || intent == null) {
                deliver(token, -1, "", "", true, false);
                return;
            }
            List<Uri> uris = new ArrayList<>();
            ClipData clip = intent.getClipData();
            if (clip == null) uris.add(intent.getData());
            else for (int i = 0; i < Math.min(clip.getItemCount(), MAX_FILES); i++) {
                uris.add(clip.getItemAt(i).getUri());
            }
            boolean truncated = clip != null && clip.getItemCount() > MAX_FILES;
            new Thread(() -> readAll(token, uris, truncated), "atlas-quiz-import").start();
        } else if (request == CREATE) {
            File file;
            synchronized (this) {
                file = exporting;
                exporting = null;
            }
            if (file == null) return;
            Uri uri = intent == null ? null : intent.getData();
            if (code == Activity.RESULT_OK && contentUri(uri)) {
                new Thread(() -> write(uri, file), "atlas-quiz-export").start();
            } else {
                file.delete();
                if (code == Activity.RESULT_OK) exportError();
            }
        }
    }

    synchronized void clearStage() {
        if (staged != null) staged.delete();
        staged = null;
        stagedBytes = 0;
    }

    private static boolean contentUri(Uri uri) {
        return uri != null && "content".equals(uri.getScheme()) && uri.getAuthority() != null;
    }

    private String readName(Uri uri) {
        try (Cursor metadata = activity.getContentResolver().query(uri,
                new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (metadata != null && metadata.moveToFirst()) {
                String name = metadata.getString(0);
                if (name != null && !name.isEmpty()) return name;
            }
        }
        return "questions.json";
    }

    private String read(Uri uri, int maxBytes) throws IOException {
        try (InputStream stream = activity.getContentResolver().openInputStream(uri);
                ByteArrayOutputStream content = new ByteArrayOutputStream()) {
            if (stream == null) throw new IOException("Missing quiz data");
            byte[] buffer = new byte[16384];
            for (int count; (count = stream.read(buffer)) != -1;) {
                if (content.size() + count > maxBytes) throw new IOException("Quiz file too large");
                content.write(buffer, 0, count);
            }
            return StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(content.toByteArray())).toString();
        }
    }

    private void readAll(String token, List<Uri> uris, boolean truncated) {
        int remaining = 2 * MAX_BYTES;
        for (int i = 0; i < uris.size(); i++) {
            Uri uri = uris.get(i);
            String name = "questions.json";
            try {
                if (!contentUri(uri)) throw new IOException("Invalid quiz document URI");
                name = readName(uri);
                String content = read(uri, Math.min(remaining, MAX_BYTES));
                remaining -= content.getBytes(StandardCharsets.UTF_8).length;
                deliver(token, i, name, "", false, false);
                for (int start = 0; start < content.length();) {
                    int end = Math.min(start + CHUNK, content.length());
                    if (end < content.length() && Character.isHighSurrogate(content.charAt(end - 1))) end--;
                    deliver(token, i, name, content.substring(start, end), false, false);
                    start = end;
                }
            } catch (IOException | RuntimeException error) {
                deliver(token, i, name, "", false, true);
            }
        }
        deliver(token, -1, "", "", true, truncated);
    }

    private static String quote(String value) {
        return JSONObject.quote(value).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
    }

    private void deliver(String token, int index, String name, String content, boolean last, boolean error) {
        activity.runOnUiThread(() -> host.script("window.atlasQuizFile && window.atlasQuizFile("
                + quote(token) + "," + index + "," + quote(name) + "," + quote(content) + "," + last + "," + error + ")"));
    }

    private void write(Uri uri, File file) {
        try (FileInputStream input = new FileInputStream(file);
                OutputStream output = activity.getContentResolver().openOutputStream(uri, "wt")) {
            if (output == null) throw new IOException("Missing destination");
            byte[] buffer = new byte[16384];
            for (int count; (count = input.read(buffer)) != -1;) output.write(buffer, 0, count);
        } catch (IOException | RuntimeException error) {
            activity.runOnUiThread(this::exportError);
        } finally {
            file.delete();
        }
    }

    private void exportError() {
        host.toast("Chưa lưu được tệp bộ đề.", "Не удалось сохранить банк.");
    }
}
