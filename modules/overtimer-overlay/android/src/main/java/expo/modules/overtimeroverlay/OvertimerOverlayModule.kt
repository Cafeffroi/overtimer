package expo.modules.overtimeroverlay

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class OvertimerOverlayModule : Module() {
  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("OvertimerOverlay")

    Events("onAction")

    OnCreate {
      OverlayController.init(context)
      OverlayController.listener = { sendEvent("onAction", it) }
    }

    OnDestroy {
      OverlayController.listener = null
    }

    OnActivityEntersForeground {
      OverlayController.setAppForeground(true)
    }

    OnActivityEntersBackground {
      OverlayController.setAppForeground(false)
    }

    Function("canDrawOverlays") {
      OverlayController.canDrawOverlays()
    }

    Function("requestPermission") {
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:${context.packageName}"),
      ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("sync") { payload: SyncPayload ->
      OverlayController.sync(payload)
    }
  }
}
