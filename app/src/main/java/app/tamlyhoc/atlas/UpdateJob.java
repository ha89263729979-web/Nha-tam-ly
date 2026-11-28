package app.tamlyhoc.atlas;

import android.app.job.JobParameters;
import android.app.job.JobService;

import java.util.HashSet;
import java.util.Set;

public final class UpdateJob extends JobService {
    private final Set<JobParameters> active = new HashSet<>();

    @Override public boolean onStartJob(JobParameters params) {
        active.add(params);
        AppUpdater.get(this).refresh(false, () -> getMainExecutorCompat(() -> {
            if (active.remove(params)) jobFinished(params, false);
        }));
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        active.remove(params);
        return true;
    }

    private void getMainExecutorCompat(Runnable action) {
        new android.os.Handler(getMainLooper()).post(action);
    }
}
