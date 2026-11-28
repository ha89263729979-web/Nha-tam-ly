package app.tamlyhoc.atlas;

import org.json.JSONException;
import org.json.JSONObject;

final class ReleaseManifest {
    static final String APK_NAME = "TamLyHoc.apk";
    static final long MAX_APK_BYTES = 128L * 1024 * 1024;

    final int code;
    final String name;
    final String tag;
    final String sha256;
    final String signingSha256;
    final long size;
    final String json;

    private ReleaseManifest(int code, String name, String tag, String sha256,
                            String signingSha256, long size, String json) {
        this.code = code;
        this.name = name;
        this.tag = tag;
        this.sha256 = sha256;
        this.signingSha256 = signingSha256;
        this.size = size;
        this.json = json;
    }

    static ReleaseManifest parse(String json, String expectedPackage) throws JSONException {
        JSONObject object = new JSONObject(json);
        String name = object.getString("versionName");
        String tag = object.getString("tag");
        String hash = object.getString("sha256");
        String signingHash = object.getString("signingSha256");
        long code = object.getLong("versionCode");
        long size = object.getLong("size");

        if (object.getInt("schema") != 1
                || !expectedPackage.equals(object.getString("packageName"))
                || !APK_NAME.equals(object.getString("apk"))
                || code <= 0 || code > Integer.MAX_VALUE
                || !name.matches("[0-9]+\\.[0-9]+\\.[0-9]+")
                || !tag.equals("v" + name)
                || !hash.matches("[a-f0-9]{64}")
                || !signingHash.matches("[a-f0-9]{64}")
                || size <= 0 || size > MAX_APK_BYTES) {
            throw new JSONException("Invalid update manifest");
        }
        return new ReleaseManifest((int) code, name, tag, hash, signingHash, size, json);
    }
}
