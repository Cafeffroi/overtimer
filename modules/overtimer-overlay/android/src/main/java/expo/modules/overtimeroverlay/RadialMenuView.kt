package expo.modules.overtimeroverlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

data class RadialMenuItem(val label: String, val icon: String, val color: Int, val onSelect: () -> Unit)

@SuppressLint("ViewConstructor")
class RadialMenuView(
  context: Context,
  items: List<RadialMenuItem>,
  private val anchorX: Int,
  private val anchorY: Int,
  private val onClose: () -> Unit,
) : FrameLayout(context) {

  private val density = resources.displayMetrics.density
  private fun dp(v: Float) = (v * density).toInt()

  private val menu = FrameLayout(context)
  private val itemViews = items.map { itemView(it) }

  init {
    setOnClickListener { onClose() }
    addView(menu, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    itemViews.forEach { menu.addView(it, LayoutParams(dp(ITEM_DP), dp(ITEM_DP), Gravity.TOP or Gravity.START)) }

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

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    super.onLayout(changed, left, top, right, bottom)
    val origin = IntArray(2).also { getLocationOnScreen(it) }
    val cx = (anchorX - origin[0]).toFloat()
    val cy = (anchorY - origin[1]).toFloat()
    menu.pivotX = cx
    menu.pivotY = cy
    val half = ITEM_DP * density / 2
    positions(cx, cy, (right - left).toFloat(), (bottom - top).toFloat()).forEachIndexed { i, (x, y) ->
      itemViews[i].translationX = x - half
      itemViews[i].translationY = y - half
    }
  }

  private fun positions(cx: Float, cy: Float, width: Float, height: Float): List<Pair<Float, Float>> {
    val count = itemViews.size
    val radius = RADIUS_DP * density
    val inset = (ITEM_DP / 2 + EDGE_MARGIN_DP) * density
    val maxX = (width - inset).coerceAtLeast(inset)
    val maxY = (height - inset).coerceAtLeast(inset)

    fun at(angle: Double) = Pair(cx + (cos(angle) * radius).toFloat(), cy + (sin(angle) * radius).toFloat())
    fun overflow(points: List<Pair<Float, Float>>) = points.sumOf { (x, y) ->
      (abs(x - x.coerceIn(inset, maxX)) + abs(y - y.coerceIn(inset, maxY))).toDouble()
    }

    val circle = List(count) { at(-PI / 2 + it * 2 * PI / count) }
    if (overflow(circle) == 0.0) return circle

    val inward = atan2((height / 2 - cy).toDouble(), (width / 2 - cx).toDouble())
    val arc = (0 until DIRECTIONS)
      .map { it * 2 * PI / DIRECTIONS }
      .map { direction ->
        val points = List(count) { at(direction + (it - (count - 1) / 2.0) * ARC_STEP) }
        points to overflow(points) + (1 - cos(direction - inward)) * 0.1
      }
      .minByOrNull { it.second }!!
      .first
    val ordered = if (arc.first().second > arc.last().second) arc.reversed() else arc
    return ordered.map { (x, y) -> Pair(x.coerceIn(inset, maxX), y.coerceIn(inset, maxY)) }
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
    private const val EDGE_MARGIN_DP = 2f
    private const val DIRECTIONS = 24
    private const val ARC_STEP = 52 * PI / 180
    private val TEXT_PRIMARY = Color.parseColor("#F5F0EB")
    private val BORDER = Color.parseColor("#306B5D53")
    val RESET_COLOR = Color.parseColor("#30B08968")
    val RESET_COUNTER_COLOR = Color.parseColor("#30FBBF24")
    val CLOSE_COLOR = Color.parseColor("#30EF4444")
  }
}
