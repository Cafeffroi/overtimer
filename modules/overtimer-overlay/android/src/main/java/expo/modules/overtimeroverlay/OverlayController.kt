package expo.modules.overtimeroverlay

import android.content.Context
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.view.Gravity
import android.view.WindowManager

object OverlayController : BubbleView.Callbacks {
  private const val TICK_MS = 100L
  private val VIBRATION_PATTERN = longArrayOf(0, 800, 600)

  private val main = Handler(Looper.getMainLooper())
  private lateinit var context: Context
  private val windowManager by lazy { context.getSystemService(Context.WINDOW_SERVICE) as WindowManager }

  private var timers: List<OverlayTimer> = emptyList()
  private var payload = SyncPayload()
  private var appInForeground = true
  private var ticking = false
  private var vibrating = false

  private val bubbles = LinkedHashMap<String, Pair<BubbleView, WindowManager.LayoutParams>>()
  private var menu: Pair<String, RadialMenuView>? = null
  private val positions = HashMap<String, Pair<Int, Int>>()

  var listener: ((Map<String, Any?>) -> Unit)? = null

  fun init(ctx: Context) {
    context = ctx.applicationContext
  }

  fun canDrawOverlays(): Boolean = Settings.canDrawOverlays(context)

  fun sync(next: SyncPayload) = main.post {
    payload = next
    timers = next.timers.map(OverlayTimer::from)
    reconcile()
  }

  fun setAppForeground(foreground: Boolean) = main.post {
    appInForeground = foreground
    reconcile()
  }

  val notificationTitle get() = payload.notificationTitle
  val notificationBody get() = payload.notificationBody

  private fun overlayAllowed() = payload.enabled && canDrawOverlays()

  private fun visibleTimers() =
    if (!appInForeground && overlayAllowed()) timers.filter { it.floatVisible && it.status != "idle" } else emptyList()

  private fun reconcile() {
    updateService()
    renderBubbles()
    updateTicker()
    updateVibration()
  }

  private fun updateService() {
    val needed = overlayAllowed() && timers.any { it.floatVisible && it.status != "idle" }
    if (needed) OverlayService.start(context) else OverlayService.stop(context)
  }

  private fun renderBubbles() {
    val visible = visibleTimers()
    val keys = visible.map { it.key }.toSet()

    if (menu?.first !in keys) closeMenu()

    bubbles.keys.filter { it !in keys }.forEach { key ->
      bubbles.remove(key)?.let { (view, _) ->
        view.release()
        runCatching { windowManager.removeView(view) }
      }
    }

    val metrics = context.resources.displayMetrics
    val size = (BubbleView.SIZE_DP * metrics.density).toInt()
    visible.forEachIndexed { index, timer ->
      val existing = bubbles[timer.key]
      if (existing != null) {
        existing.first.render(timer, payload.bubbleOpacity.toFloat(), payload.restartLabel)
        return@forEachIndexed
      }
      val (x, y) = positions[timer.key] ?: Pair(
        metrics.widthPixels - size - (16 * metrics.density).toInt(),
        ((120 + index * 92) * metrics.density).toInt(),
      )
      val params = WindowManager.LayoutParams(
        size,
        size,
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
        PixelFormat.TRANSLUCENT,
      ).apply {
        gravity = Gravity.TOP or Gravity.START
        this.x = x
        this.y = y
      }
      val view = BubbleView(context, this)
      view.render(timer, payload.bubbleOpacity.toFloat(), payload.restartLabel)
      runCatching { windowManager.addView(view, params) }
        .onSuccess { bubbles[timer.key] = view to params }
    }
  }

  private fun updateTicker() {
    val shouldTick = !appInForeground && timers.any { it.isRunning }
    if (shouldTick && !ticking) {
      ticking = true
      main.postDelayed(tick, TICK_MS)
    } else if (!shouldTick && ticking) {
      ticking = false
      main.removeCallbacks(tick)
    }
  }

  private val tick = object : Runnable {
    override fun run() {
      if (!ticking) return
      val now = System.currentTimeMillis()
      timers.filter { it.isRunning }.forEach { t ->
        t.remainingMs = (t.endTime - now).coerceAtLeast(0)
        if (t.remainingMs == 0L) {
          t.status = "finished"
          t.alerting = payload.vibrateOnFinish && t.floatVisible
          emit(t, "finish")
        }
      }
      renderBubbles()
      updateVibration()
      if (timers.any { it.isRunning }) main.postDelayed(this, TICK_MS) else ticking = false
    }
  }

  private fun updateVibration() {
    val alerting = timers.any { it.alerting }
    if (alerting && !appInForeground && !vibrating) {
      vibrating = true
      vibrator().vibrate(VibrationEffect.createWaveform(VIBRATION_PATTERN, 0))
    } else if (!alerting && vibrating) {
      vibrating = false
      vibrator().cancel()
    }
  }

  private fun vibrator(): Vibrator =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
    }

  private fun emit(timer: OverlayTimer, action: String) {
    listener?.invoke(timer.toEvent(action))
  }

  private fun update(key: String, action: (OverlayTimer) -> String?) {
    val timer = timers.find { it.key == key } ?: return
    val name = action(timer) ?: return
    emit(timer, name)
    reconcile()
  }

  override fun onTap(view: BubbleView) = update(view.key) { t ->
    val now = System.currentTimeMillis()
    when {
      t.isFinished && t.alerting -> {
        t.alerting = false
        "acknowledge"
      }
      t.isFinished -> {
        t.status = "running"
        t.remainingMs = t.totalMs
        t.endTime = now + t.totalMs
        "restart"
      }
      t.isRunning -> {
        t.remainingMs = (t.endTime - now).coerceAtLeast(0)
        t.status = "paused"
        "pause"
      }
      t.status == "paused" -> {
        t.endTime = now + t.remainingMs
        t.status = "running"
        "resume"
      }
      else -> null
    }
  }

  override fun onDoubleTap(view: BubbleView) = update(view.key) { t ->
    if (t.isFinished) {
      null
    } else {
      t.status = "paused"
      t.remainingMs = t.totalMs
      t.alerting = false
      "rewind"
    }
  }

  override fun onLongPress(view: BubbleView) {
    val timer = visibleTimers().find { it.key == view.key } ?: return
    closeMenu()
    val items = listOf(
      RadialMenuItem(payload.menuResetLabel, "↺", RadialMenuView.RESET_COLOR) { resetTimer(timer.key) },
      RadialMenuItem(payload.menuResetCounterLabel, timer.startCount.toString(), RadialMenuView.RESET_COUNTER_COLOR) {
        update(timer.key) { "resetCounter" }
      },
      RadialMenuItem(payload.menuCloseLabel, "✕", RadialMenuView.CLOSE_COLOR) { dismissBubble(timer.key) },
    )
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
      WindowManager.LayoutParams.FLAG_DIM_BEHIND,
      PixelFormat.TRANSLUCENT,
    ).apply { dimAmount = 0.7f }
    val origin = IntArray(2).also { view.getLocationOnScreen(it) }
    val menuView = RadialMenuView(
      context,
      items,
      origin[0] + view.width / 2,
      origin[1] + view.height / 2,
    ) { closeMenu() }
    runCatching { windowManager.addView(menuView, params) }
      .onSuccess { menu = timer.key to menuView }
  }

  private fun closeMenu() {
    val (_, view) = menu ?: return
    menu = null
    runCatching { windowManager.removeView(view) }
  }

  private fun resetTimer(key: String) = update(key) { t ->
    t.status = "idle"
    t.remainingMs = t.totalMs
    t.alerting = false
    "reset"
  }

  private fun dismissBubble(key: String) = update(key) { t ->
    t.floatVisible = false
    t.alerting = false
    "dismiss"
  }

  override fun onDrag(view: BubbleView, dx: Int, dy: Int) {
    val params = bubbles[view.key]?.second ?: return
    params.x += dx
    params.y += dy
    runCatching { windowManager.updateViewLayout(view, params) }
  }

  override fun onDragEnd(view: BubbleView) {
    val params = bubbles[view.key]?.second ?: return
    positions[view.key] = params.x to params.y
  }
}
