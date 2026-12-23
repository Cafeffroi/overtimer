package expo.modules.overtimeroverlay

import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs

@SuppressLint("ViewConstructor")
class BubbleView(
  context: Context,
  private val callbacks: Callbacks,
) : FrameLayout(context) {

  interface Callbacks {
    fun onDrag(view: BubbleView, dx: Int, dy: Int)
    fun onDragEnd(view: BubbleView)
    fun onTap(view: BubbleView)
    fun onDoubleTap(view: BubbleView)
    fun onLongPress(view: BubbleView)
  }

  var key: String = ""

  private val density = resources.displayMetrics.density
  private fun dp(v: Float) = (v * density).toInt()

  private val background = GradientDrawable().apply {
    shape = GradientDrawable.OVAL
    setColor(BG)
  }
  private val labelView = text(9f, TEXT_SECONDARY, Typeface.DEFAULT_BOLD).apply {
    maxWidth = dp(SIZE_DP - 16f)
    setSingleLine()
    ellipsize = TextUtils.TruncateAt.END
  }
  private val timeView = text(15f, TEXT_PRIMARY, Typeface.DEFAULT_BOLD).apply {
    fontFeatureSettings = "tnum"
  }
  private val dotView = View(context).apply {
    background = GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(SUCCESS)
    }
  }
  private var blink: ObjectAnimator? = null

  init {
    setBackground(background)
    val column = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      addView(labelView)
      addView(timeView)
      addView(dotView, LinearLayout.LayoutParams(dp(6f), dp(6f)).apply { topMargin = dp(2f) })
    }
    addView(column, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    setOnTouchListener(TouchHandler())
  }

  fun render(timer: OverlayTimer, seeThrough: Boolean, restartLabel: String) {
    key = timer.key
    val finished = timer.isFinished
    background.setStroke(dp(2f), if (finished) SUCCESS else ACCENT)

    if (finished && !timer.alerting) {
      labelView.text = "▶"
      labelView.setTextColor(SUCCESS)
      labelView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
      timeView.text = restartLabel.uppercase()
      timeView.setTextColor(SUCCESS)
      timeView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9f)
    } else {
      labelView.text = timer.label
      labelView.setTextColor(TEXT_SECONDARY)
      labelView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9f)
      timeView.text = formatMs(timer.remainingMs)
      timeView.setTextColor(if (finished) SUCCESS else TEXT_PRIMARY)
      timeView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
    }
    dotView.visibility = if (timer.isRunning) View.VISIBLE else View.INVISIBLE

    if (finished && timer.alerting) {
      if (blink == null) {
        blink = ObjectAnimator.ofFloat(this, "alpha", 1f, 0.15f).apply {
          duration = 300
          repeatMode = ValueAnimator.REVERSE
          repeatCount = ValueAnimator.INFINITE
          start()
        }
      }
    } else {
      blink?.cancel()
      blink = null
      alpha = if (seeThrough && !finished) 0.75f else 1f
    }
  }

  fun release() {
    blink?.cancel()
    blink = null
  }

  private fun text(sizeSp: Float, color: Int, face: Typeface) = TextView(context).apply {
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
    setTextColor(color)
    typeface = face
    gravity = Gravity.CENTER
    includeFontPadding = false
  }

  private inner class TouchHandler : OnTouchListener {
    private val slop = ViewConfiguration.get(context).scaledTouchSlop
    private val handler = Handler(Looper.getMainLooper())
    private var downX = 0f
    private var downY = 0f
    private var lastX = 0f
    private var lastY = 0f
    private var moved = false
    private var longFired = false
    private var lastTapAt = 0L
    private val longPress = Runnable {
      longFired = true
      lastTapAt = 0
      callbacks.onLongPress(this@BubbleView)
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouch(v: View, e: MotionEvent): Boolean {
      when (e.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          downX = e.rawX; downY = e.rawY
          lastX = e.rawX; lastY = e.rawY
          moved = false
          longFired = false
          handler.postDelayed(longPress, LONG_PRESS_MS)
        }
        MotionEvent.ACTION_MOVE -> {
          if (!moved && (abs(e.rawX - downX) > slop || abs(e.rawY - downY) > slop)) {
            moved = true
            handler.removeCallbacks(longPress)
          }
          if (moved) {
            callbacks.onDrag(this@BubbleView, (e.rawX - lastX).toInt(), (e.rawY - lastY).toInt())
            lastX = e.rawX; lastY = e.rawY
          }
        }
        MotionEvent.ACTION_UP -> {
          handler.removeCallbacks(longPress)
          when {
            moved -> {
              lastTapAt = 0
              callbacks.onDragEnd(this@BubbleView)
            }
            longFired -> Unit
            else -> {
              val now = System.currentTimeMillis()
              if (now - lastTapAt <= DOUBLE_TAP_MS) {
                lastTapAt = 0
                callbacks.onDoubleTap(this@BubbleView)
              } else {
                lastTapAt = now
                callbacks.onTap(this@BubbleView)
              }
            }
          }
        }
        MotionEvent.ACTION_CANCEL -> handler.removeCallbacks(longPress)
      }
      return true
    }
  }

  companion object {
    const val SIZE_DP = 80f
    private const val LONG_PRESS_MS = 600L
    private const val DOUBLE_TAP_MS = 300L
    private val BG = Color.parseColor("#EE0D0A08")
    private val TEXT_PRIMARY = Color.parseColor("#F5F0EB")
    private val TEXT_SECONDARY = Color.parseColor("#A8968A")
    private val ACCENT = Color.parseColor("#FF6B35")
    private val SUCCESS = Color.parseColor("#4ADE80")

    fun formatMs(ms: Long): String {
      val total = ms / 1000
      val h = total / 3600
      val m = (total % 3600) / 60
      val s = total % 60
      return if (h > 0) "%02d:%02d:%02d".format(h, m, s) else "%02d:%02d".format(m, s)
    }
  }
}
