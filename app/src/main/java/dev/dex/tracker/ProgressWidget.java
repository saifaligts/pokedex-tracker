package dev.dex.tracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public final class ProgressWidget extends AppWidgetProvider {
    private static final String CACHE = "released_progress";

    static void publish(Context context, int caught, int seen, int total) {
        if (total <= 0 || caught < 0 || seen < 0 || caught > total || seen > total - caught) return;
        context.getSharedPreferences(CACHE, Context.MODE_PRIVATE).edit()
                .putInt("caught", caught).putInt("seen", seen).putInt("total", total).apply();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ProgressWidget.class));
        if (ids.length > 0) update(context, manager, ids);
    }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        update(context, manager, ids);
    }

    private static void update(Context context, AppWidgetManager manager, int[] ids) {
        SharedPreferences cache = context.getSharedPreferences(CACHE, Context.MODE_PRIVATE);
        int total = cache.getInt("total", 0);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.progress_widget);
        if (total > 0) {
            int caught = cache.getInt("caught", 0);
            int seen = cache.getInt("seen", 0);
            views.setTextViewText(R.id.widget_count, context.getString(R.string.widget_count, caught, total));
            views.setTextViewText(R.id.widget_detail,
                    context.getString(R.string.widget_detail, caught * 100.0 / total, seen));
            views.setProgressBar(R.id.widget_progress, total, caught, false);
        }
        Intent open = new Intent(context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(
                context, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        manager.updateAppWidget(ids, views);
    }
}
