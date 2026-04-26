package com.authservice.demo.android.motion

import androidx.compose.animation.ContentTransform
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith

/**
 * Named motion slots used across screens. Slot names match `demo-web/docs/motion.md` exactly so
 * cross-team readers don't have to translate.
 *
 * Construct an instance via the [MotionPresetRegistry]; never inline `tween`/`spring` calls in
 * Composables (see [docs/motion.md](../../../../../../../../docs/motion.md)).
 *
 * `tabSwitch`, `tabTitle`, and `formSwitch` are exposed as concrete [ContentTransform] values;
 * use them at call sites with `AnimatedContent(transitionSpec = { motion.tabSwitch })`.
 */
data class MotionPresets(
    val pageEnter: TransitionSet,
    val fadeInUp: TransitionSet,
    val fadeInDown: TransitionSet,
    val fadeIn: TransitionSet,
    val scaleIn: TransitionSet,
    val tabSwitch: ContentTransform,
    val tabTitle: ContentTransform,
    val formSwitch: ContentTransform,
    val cardItem: TransitionSet,
    val listItem: (Int) -> TransitionSet,
    val heroItem: (Long) -> TransitionSet,
    val otpDigit: (Int) -> TransitionSet,
    val pressable: AnimationSpec<Float>,
    val qrReveal: TransitionSet,
)

/** Pair of [EnterTransition] + [ExitTransition] used by `AnimatedVisibility` and `composable<>`. */
data class TransitionSet(
    val enter: EnterTransition,
    val exit: ExitTransition,
)

/* ---------- Helpers ---------- */

private fun slideThenFade(durationMs: Int, slideDp: Int): TransitionSet = TransitionSet(
    enter = fadeIn(tween(durationMs, easing = FastOutSlowInEasing)) +
        slideInVertically(tween(durationMs, easing = FastOutSlowInEasing)) { slideDp },
    exit = fadeOut(tween(durationMs / 2, easing = LinearOutSlowInEasing)),
)

private fun fadeOnly(durationMs: Int): TransitionSet = TransitionSet(
    enter = fadeIn(tween(durationMs, easing = FastOutSlowInEasing)),
    exit = fadeOut(tween(durationMs / 2, easing = LinearOutSlowInEasing)),
)

private fun scalePop(durationMs: Int, fromScale: Float): TransitionSet = TransitionSet(
    enter = fadeIn(tween(durationMs)) + scaleIn(tween(durationMs), initialScale = fromScale),
    exit = fadeOut(tween(durationMs / 2)) + scaleOut(tween(durationMs / 2), targetScale = fromScale),
)

internal object MotionPresetFactories {

    fun standard(): MotionPresets = MotionPresets(
        pageEnter = slideThenFade(280, slideDp = 16),
        fadeInUp = slideThenFade(220, slideDp = 24),
        fadeInDown = TransitionSet(
            enter = fadeIn(tween(220)) + slideInVertically(tween(220)) { -it / 4 },
            exit = fadeOut(tween(120)),
        ),
        fadeIn = fadeOnly(200),
        scaleIn = scalePop(240, fromScale = 0.94f),
        tabSwitch = (fadeIn(tween(180)) + slideInHorizontally(tween(220)) { it / 6 })
            .togetherWith(fadeOut(tween(120)) + slideOutHorizontally(tween(160)) { -it / 6 }),
        tabTitle = fadeIn(tween(160)).togetherWith(fadeOut(tween(120))),
        formSwitch = (fadeIn(tween(220)) + slideInHorizontally(tween(220)) { it / 8 })
            .togetherWith(fadeOut(tween(140))),
        cardItem = slideThenFade(260, slideDp = 12),
        listItem = { index ->
            TransitionSet(
                enter = fadeIn(tween(220, delayMillis = (index * 30).coerceAtMost(180))) +
                    slideInVertically(tween(220, delayMillis = (index * 30).coerceAtMost(180))) { 16 },
                exit = fadeOut(tween(120)),
            )
        },
        heroItem = { delay ->
            TransitionSet(
                enter = fadeIn(tween(320, delayMillis = delay.toInt())) +
                    slideInVertically(tween(320, delayMillis = delay.toInt())) { 32 },
                exit = fadeOut(tween(120)),
            )
        },
        otpDigit = { index ->
            TransitionSet(
                enter = fadeIn(tween(180, delayMillis = (index * 40))) +
                    scaleIn(tween(180, delayMillis = (index * 40)), initialScale = 0.85f),
                exit = fadeOut(tween(80)),
            )
        },
        pressable = spring(stiffness = Spring.StiffnessMedium, dampingRatio = Spring.DampingRatioMediumBouncy),
        qrReveal = scalePop(360, fromScale = 0.92f),
    )

    fun subtle(): MotionPresets = standard().copy(
        pageEnter = fadeOnly(180),
        fadeInUp = fadeOnly(180),
        fadeInDown = fadeOnly(180),
        cardItem = fadeOnly(180),
        listItem = { fadeOnly(180) },
        heroItem = { fadeOnly(180) },
    )

    fun playful(): MotionPresets = standard().copy(
        pressable = spring(stiffness = Spring.StiffnessMediumLow, dampingRatio = Spring.DampingRatioHighBouncy),
        scaleIn = scalePop(360, fromScale = 0.85f),
        qrReveal = scalePop(420, fromScale = 0.85f),
    )

    fun none(): MotionPresets = MotionPresets(
        pageEnter = TransitionSet(EnterTransition.None, ExitTransition.None),
        fadeInUp = TransitionSet(EnterTransition.None, ExitTransition.None),
        fadeInDown = TransitionSet(EnterTransition.None, ExitTransition.None),
        fadeIn = TransitionSet(EnterTransition.None, ExitTransition.None),
        scaleIn = TransitionSet(EnterTransition.None, ExitTransition.None),
        tabSwitch = fadeIn(tween(0)).togetherWith(fadeOut(tween(0))),
        tabTitle = fadeIn(tween(0)).togetherWith(fadeOut(tween(0))),
        formSwitch = fadeIn(tween(0)).togetherWith(fadeOut(tween(0))),
        cardItem = TransitionSet(EnterTransition.None, ExitTransition.None),
        listItem = { TransitionSet(EnterTransition.None, ExitTransition.None) },
        heroItem = { TransitionSet(EnterTransition.None, ExitTransition.None) },
        otpDigit = { TransitionSet(EnterTransition.None, ExitTransition.None) },
        pressable = tween(0),
        qrReveal = TransitionSet(EnterTransition.None, ExitTransition.None),
    )
}
