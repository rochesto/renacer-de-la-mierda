package com.rochesto.renacer;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

// La postal y el vídeo de js/postal.js: el menú de compartir de Android y la galería. No pide ningún permiso.
@CapacitorPlugin(name = "Compartir")
public class CompartirPlugin extends Plugin {

    // nombre sin carpetas: solo letras, números, puntos y guiones
    private String nameOf(PluginCall call) {
        return call.getString("nombre", "renacer.png").replaceAll("[^A-Za-z0-9._-]", "-");
    }

    private byte[] bytesOf(PluginCall call) throws IOException {
        String data = call.getString("datos");
        if (data == null) throw new IOException("sin datos");
        return Base64.decode(data, Base64.DEFAULT);
    }

    @PluginMethod
    public void compartir(PluginCall call) {
        try {
            share(call);
            call.resolve();
        } catch (Exception e) {
            call.reject("No se ha podido compartir", e);
        }
    }

    private void share(PluginCall call) throws IOException {
        File dir = new File(getContext().getCacheDir(), "compartir");
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete(); // solo se guarda lo último
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("sin sitio");
        File file = new File(dir, nameOf(call));
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(bytesOf(call));
        }
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
        Intent send = new Intent(Intent.ACTION_SEND)
            .setType(call.getString("tipo", "image/png"))
            .putExtra(Intent.EXTRA_STREAM, uri)
            .putExtra(Intent.EXTRA_TEXT, call.getString("texto", ""))
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(ClipData.newRawUri(null, uri)); // para que el menú enseñe la imagen
        getActivity().startActivity(Intent.createChooser(send, null));
    }

    // en la galería, desde Android 10. En los anteriores haría falta un permiso: se abre el menú de compartir
    @PluginMethod
    public void guardar(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                share(call);
                call.resolve(new JSObject().put("galeria", false));
                return;
            }
            String type = call.getString("tipo", "image/png");
            boolean video = type.startsWith("video/");
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, nameOf(call));
            v.put(MediaStore.MediaColumns.MIME_TYPE, type);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, video ? "Movies/Renacer" : "Pictures/Renacer");
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            ContentResolver r = getContext().getContentResolver();
            Uri uri = r.insert(video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (uri == null) throw new IOException("sin galería");
            try (OutputStream out = r.openOutputStream(uri)) {
                if (out == null) throw new IOException("sin galería");
                out.write(bytesOf(call));
            } catch (IOException e) {
                r.delete(uri, null, null); // que no quede a medias
                throw e;
            }
            v.clear();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0);
            r.update(uri, v, null, null);
            call.resolve(new JSObject().put("galeria", true));
        } catch (Exception e) {
            call.reject("No se ha podido guardar", e);
        }
    }
}
