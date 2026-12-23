package expo.modules.overtimeroverlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

data class RadialMenuItem(val label: String, val icon: String, val color: Int, val onSelect: () -> Unit)

@SuppressLint("ViewConstructor")
class RadialMenuView(
  context: Context,
  items: List<RadialMenuItem>,
  private val onClose: () -> Unit,
) : FrameLayout(context) {

  private val density = resources.displayMetrics.density
  private fun dp(v: Float) = (v * density).toInt()

  init {
    setOnClickListener { onClose() }

    val menu = FrameLayout(context)
    val menuSize = dp(RADIUS_DP * 2 + 80f)
    addView(menu, LayoutParams(menuSize, menuSize, Gravity.CENTER))

    val dot = View(context).apply { background = oval(ACCENT) }
    menu.addView(dot, LayoutParams(dp(16f), dp(16f), Gravity.CENTER))

    items.forEachIndexed { index, item ->
      val angle = -PI / 2 + index * 2 * PI / items.size
      val view = itemView(item).apply {
        translationX = (cos(angle) * RADIUS_DP * density).toFloat()
        translationY = (sin(angle) * RADIUS_DP * density).toFloat()
      }
      menu.addView(view, LayoutParams(dp(ITEM_DP), dp(ITEM_DP), Gravity.CENTER))
    }

    menu.alpha = 0f
    menu.scaleX = 0.5f
    menu.scaleY = 0.5f
    menu.animate()
      .alpha(1f)
      .scaleX(1f)
      .scaleY(1f)
      .setDuration(220)
      .setInterpolator(OvershootInterpolator())
      .start()
  }

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (event.keyCode != KeyEvent.KEYCODE_BACK) return super.dispatchKeyEvent(event)
    if (event.action == KeyEvent.ACTION_UP) onClose()
    return true
  }

  private fun itemView(item: RadialMenuItem) = LinearLayout(context).apply {
    orientation = LinearLayout.VERTICAL
    gravity = Gravity.CENTER
    background = oval(item.color).apply { setStroke(dp(1f), BORDER) }
    addView(text(item.icon, 22f, Typeface.DEFAULT))
    addView(text(item.label, 10f, Typeface.DEFAULT_BOLD))
    setOnClickListener {
      onClose()
      item.onSelect()
    }
  }

  private fun oval(color: Int) = GradientDrawable().apply {
    shape = GradientDrawable.OVAL
    setColor(color)
  }

  private fun text(value: String, sizeSp: Float, face: Typeface) = TextView(context).apply {
    text = value
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
    setTextColor(TEXT_PRIMARY)
    typeface = face
    gravity = Gravity.CENTER
    setSingleLine()
  }

  companion object {
    private const val RADIUS_DP = 90f
    private const val ITEM_DP = 72f
    private val ACCENT = Color.parseColor("#FF6B35")
    private val TEXT_PRIMARY = Color.parseColor("#F5F0EB")
    private val BORDER = Color.parseColor("#306B5D53")
    val RESET_COLOR = Color.parseColor("#30B08968")
    val RESET_COUNTER_COLOR = Color.parseColor("#30FBBF24")
    val CLOSE_COLOR = Color.parseColor("#30EF4444")
  }
}
