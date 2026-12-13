package com.hefge.sensitivitylab;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;
import android.util.DisplayMetrics;
import android.view.Display;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "HefgeDevice")
public class DeviceInfoPlugin extends Plugin {

    @PluginMethod
    public void getRealDeviceInfo(PluginCall call) {
        try {
            Context ctx = getContext();
            JSObject ret = new JSObject();

            // REAL - from Android OS, not browser. Browser cannot see these.
            ret.put("brand", Build.BRAND); // e.g. TECNO
            ret.put("manufacturer", Build.MANUFACTURER); // e.g. TECNO
            ret.put("model", Build.MODEL); // e.g. TECNO Spark 20 - REAL
            ret.put("device", Build.DEVICE);
            ret.put("product", Build.PRODUCT);
            ret.put("hardware", Build.HARDWARE);
            ret.put("androidVersion", Build.VERSION.RELEASE);
            ret.put("sdkInt", Build.VERSION.SDK_INT);
            ret.put("board", Build.BOARD);

            // REAL SCREEN - from DisplayMetrics, not CSS guess
            DisplayMetrics dm = new DisplayMetrics();
            WindowManager wm = (WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE);
            Display display = wm.getDefaultDisplay();
            display.getRealMetrics(dm);

            int widthPx = dm.widthPixels;
            int heightPx = dm.heightPixels;
            float xdpi = dm.xdpi;
            float ydpi = dm.ydpi;
            int densityDpi = dm.densityDpi;
            float density = dm.density;

            // REAL INCHES: widthInch = widthPx / xdpi, heightInch = heightPx / ydpi
            double widthInch = widthPx / (double) xdpi;
            double heightInch = heightPx / (double) ydpi;
            double diagonalInch = Math.sqrt(widthInch * widthInch + heightInch * heightInch);
            // Round to 1 decimal like 6.6
            double roundedInch = Math.round(diagonalInch * 10.0) / 10.0;

            ret.put("widthPixels", widthPx);
            ret.put("heightPixels", heightPx);
            ret.put("xdpi", xdpi);
            ret.put("ydpi", ydpi);
            ret.put("densityDpi", densityDpi);
            ret.put("density", density);
            ret.put("widthInch", widthInch);
            ret.put("heightInch", heightInch);
            ret.put("screenInch", roundedInch);
            ret.put("screenInchRaw", diagonalInch);

            // REAL REFRESH - from Display
            float refresh = display.getRefreshRate(); // e.g. 90.0
            ret.put("refreshRate", refresh);
            // Supported modes
            try {
                Display.Mode[] modes = display.getSupportedModes();
                JSObject modesObj = new JSObject();
                for (int i = 0; i < modes.length; i++) {
                    modesObj.put(String.valueOf(i), modes[i].getRefreshRate());
                }
                ret.put("supportedRefreshModes", modesObj);
            } catch (Exception e) {
                ret.put("supportedRefreshModes", new JSObject());
            }

            // REAL RAM - from ActivityManager
            ActivityManager am = (ActivityManager) ctx.getSystemService(Context.ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(mi);
            long totalMemBytes = mi.totalMem;
            double totalMemGB = totalMemBytes / (1024.0 * 1024.0 * 1024.0);
            double roundedRam = Math.round(totalMemGB * 10.0) / 10.0;
            ret.put("totalRamBytes", totalMemBytes);
            ret.put("totalRamGB", roundedRam);
            ret.put("availRamBytes", mi.availMem);

            // REAL CPU
            ret.put("cpuCores", Runtime.getRuntime().availableProcessors());
            ret.put("cpuAbi", Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "unknown");

            // REAL TOUCH - Android always multi-touch, but we report max from config
            ret.put("isNative", true);
            ret.put("source", "Android Build + DisplayMetrics - REAL, not browser guess");

            call.resolve(ret);
        } catch (Exception e) {
            call.reject("NATIVE_SCAN_FAILED: " + e.getMessage());
        }
    }
}
