import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'tom_style.dart';

/// How the title of a [HatoomGallery] arrives.
enum HatoomReveal { rise, fade, blur, words, letters }

/// Pictures spiral out from the centre, blurred while they are far away and
/// sharp as they come close, around a title and a button. Tap one to open it.
///
/// It fills the space it is given.
class HatoomGallery extends StatefulWidget {
  const HatoomGallery({
    super.key,
    required this.images,
    this.kicker = '',
    this.title = 'A whole new universe',
    this.subtitle = '',
    this.button = '',
    this.onButtonPressed,
    this.labels = const ('', '', ''),
    this.place = Alignment.center,
    this.titleSize = 56,
    this.titleStyle,
    this.uppercase = false,
    this.textSize = 13,
    this.labelSize = 11,
    this.color = const Color(0xFFF5F5F4),
    this.onColor = const Color(0xFF1C1917),
    this.buttonColor,
    this.onButton,
    this.labelColor,
    this.labelOpacity = 0.6,
    this.yearColor,
    this.cardSize = 30,
    this.ratio = 1,
    this.radius = 7,
    this.border = 0,
    this.borderColor = const Color(0xFFFFFFFF),
    this.shadow = 0,
    this.grayscale = 0,
    this.cards = 16,
    this.turn = const Duration(milliseconds: 6000),
    this.turns = 2,
    this.inward = false,
    this.clockwise = false,
    this.start = 13,
    this.pull = 1.25,
    this.depth = 1,
    this.blur = 8,
    this.spin = 1,
    this.lean = 6,
    this.burst = false,
    this.reveal = HatoomReveal.rise,
    this.intro = const Duration(milliseconds: 900),
    this.zoom = true,
    this.onCardTap,
    this.pauseOnHover = true,
  });

  /// The pictures on the cards. They are cropped to fit.
  final List<ImageProvider> images;

  /// Small line above the title.
  final String kicker;
  final String title;
  final String subtitle;

  /// Text of the button. Leave it empty for no button.
  final String button;
  final VoidCallback? onButtonPressed;

  /// Three small labels along the bottom: left, middle and right.
  final (String, String, String) labels;

  /// Where the title sits.
  final Alignment place;

  /// Size of the title. It shrinks on narrow screens.
  final double titleSize;

  /// Anything else about the title: its font, weight or spacing.
  final TextStyle? titleStyle;
  final bool uppercase;

  /// Size of the kicker, the subtitle and the button.
  final double textSize;
  final double labelSize;

  /// Colour of the background.
  final Color color;

  /// Colour of what is written on the background.
  final Color onColor;

  /// Colour of the button, a tint of [onColor] when left out.
  final Color? buttonColor;

  /// Colour of the text on the button. Same as [onColor] when left out.
  final Color? onButton;

  /// Colour of the left and middle labels. Same as [onColor] when left out.
  final Color? labelColor;

  /// How solid the left and middle labels are, from 0 to 1.
  final double labelOpacity;

  /// Colour of the label on the right. Same as [onColor] when left out.
  final Color? yearColor;

  /// Size of a card as it leaves, as a percentage of the shorter side.
  final double cardSize;

  /// Shape of a card: its width divided by its height.
  final double ratio;

  /// Roundness of the corners, as a percentage of the card.
  final double radius;

  /// Thickness of a line around each card.
  final double border;
  final Color borderColor;

  /// How strong the shadow under a card is, from 0 to 1.
  final double shadow;

  /// How black and white the pictures are, from 0 to 1.
  final double grayscale;

  /// How many cards are out at once, up to 24.
  final int cards;

  /// How long a card takes to go once around.
  final Duration turn;

  /// How tight the spiral is: the times a card goes around on its way.
  final double turns;

  /// Cards travel to the centre instead of out of it.
  final bool inward;
  final bool clockwise;

  /// Where the spiral begins, as a percentage of the way to the corner.
  final double start;

  /// How the cards speed up on the way out. 1 is steady, more is slow first.
  final double pull;

  /// How much smaller the far cards are, from 0 (all one size) to 1.
  final double depth;

  /// How blurred a card is at the centre, as a percentage of its size.
  final double blur;

  /// How much a card turns along the way, from 0 (stays upright) to 1
  /// (follows the spiral).
  final double spin;

  /// Each card also leans by its own fixed angle, up to this many degrees.
  final double lean;

  /// The cards burst out of the centre at the start.
  final bool burst;

  /// How the title arrives.
  final HatoomReveal reveal;

  /// How long the title takes to arrive.
  final Duration intro;

  /// A card opens large when it is tapped.
  final bool zoom;

  /// Told which picture was tapped.
  final ValueChanged<int>? onCardTap;

  /// Stop while a mouse is over a card, so it is easy to click.
  final bool pauseOnHover;

  @override
  State<HatoomGallery> createState() => _HatoomGalleryState();
}

class _HatoomGalleryState extends State<HatoomGallery>
    with SingleTickerProviderStateMixin {
  /// Only its running time is read, so changing an option never restarts it.
  late final AnimationController _clock = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 1),
  );

  /// How long it had played before the last pause, in ms.
  double _before = 0;
  bool _still = false;
  bool _held = false;
  bool _open = false;

  static const int _maxCards = 24;

  /// A card is sharp from this point of its life on, and fully there from the
  /// next.
  static const double _sharp = 0.5;
  static const double _solid = 0.35;

  /// How long it has been playing, in ms.
  double get _time {
    if (_still) return 0;
    if (!_clock.isAnimating) return _before;
    final now = _clock.lastElapsedDuration ?? Duration.zero;
    return _before + now.inMicroseconds / 1000;
  }

  /// Plays or rests, whichever it should be doing now.
  void _sync() {
    final play = !_still && !_held && !_open;
    if (play == _clock.isAnimating) return;
    if (play) {
      _clock.repeat();
    } else {
      _before = _time;
      _clock.stop();
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _sync();
    _load();
  }

  @override
  void didUpdateWidget(HatoomGallery old) {
    super.didUpdateWidget(old);
    if (old.images != widget.images) _load();
  }

  /// Have every picture ready before its card comes out.
  void _load() {
    for (final image in widget.images) {
      precacheImage(image, context, onError: (_, _) {});
    }
  }

  void _hold(bool on) {
    _held = on;
    _sync();
  }

  Future<void> _tap(int index) async {
    widget.onCardTap?.call(index);
    if (!widget.zoom) return;
    _open = true;
    _sync();
    await showDialog<void>(
      context: context,
      barrierColor: widget.color.withValues(alpha: 0.92),
      builder: (context) => GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => Navigator.of(context).pop(),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Center(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image(
                image: widget.images[index],
                semanticLabel: 'Photo ${index + 1}',
              ),
            ),
          ),
        ),
      ),
    );
    if (!mounted) return;
    _open = false;
    _held = false;
    _sync();
  }

  @override
  void dispose() {
    _clock.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ClipRect(
      child: ColoredBox(
        color: widget.color,
        child: LayoutBuilder(
          builder: (context, box) {
            final size = box.biggest;
            return Stack(
              fit: StackFit.expand,
              children: [
                RepaintBoundary(
                  child: AnimatedBuilder(
                    animation: _clock,
                    builder: (context, _) => Stack(
                      alignment: Alignment.center,
                      children: _cards(size),
                    ),
                  ),
                ),
                AnimatedBuilder(
                  animation: _clock,
                  builder: (context, _) => _words(size),
                ),
                Positioned(
                  left: 20,
                  right: 20,
                  bottom: 16,
                  child: IgnorePointer(child: _labels()),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  /// Every card is worked out from its place in line and the time alone.
  List<Widget> _cards(Size size) {
    final count = widget.images.length;
    if (count == 0) return const [];
    final out = widget.cards.clamp(1, _maxCards);
    final slots = count * (out / count).ceil();
    final life = widget.turn.inMicroseconds / 1000 * widget.turns;
    final released = _time * out / life * (widget.inward ? -1 : 1);
    final side = size.shortestSide * widget.cardSize / 100;
    final width = side * math.sqrt(widget.ratio);
    final height = side / math.sqrt(widget.ratio);
    // From the centre to just past a corner.
    final reach =
        math.sqrt(size.width * size.width + size.height * size.height) / 2 +
        side * 0.75;
    final from = widget.start / 100;
    final intro = widget.intro.inMicroseconds / 1000;
    final blast = widget.burst && !_still && intro > 0
        ? _easeOut(_time / (intro * 1.5))
        : 1.0;
    final tappable = widget.zoom || widget.onCardTap != null;

    final shown = <(double, Widget)>[];
    for (var slot = 0; slot < slots; slot++) {
      final age = ((released + slot) % slots) / out;
      // Standing still, only the outer cards stay, so the title has room.
      if (age >= 1 || (_still && age < 0.45)) continue;
      final index = slot % count;
      final way = from + (1 - from) * math.pow(age, widget.pull);
      final angle =
          age * widget.turns * math.pi * 2 * (widget.clockwise ? 1 : -1);
      final lean = (_random(index) * 2 - 1) * widget.lean * math.pi / 180;
      final scale = (1 - widget.depth * (1 - way)) * (0.3 + 0.7 * blast);
      final soft = _still
          ? 0.0
          : math.pow(1 - (age / _sharp).clamp(0.0, 1.0), 1.2) *
                widget.blur /
                100 *
                side;

      Widget card = _picture(index, width, height);
      if (tappable) {
        card = _Tappable(
          label: 'Photo ${index + 1} of $count',
          color: widget.onColor,
          enabled: age >= 0.15,
          onTap: () => _tap(index),
          onHover: widget.pauseOnHover ? _hold : null,
          child: card,
        );
      }
      // A picture can be out twice. It is announced once.
      card = ExcludeSemantics(excluding: slot >= count, child: card);

      shown.add((
        age,
        Transform(
          key: ValueKey(slot),
          alignment: Alignment.center,
          transform:
              Matrix4.translationValues(
                  math.sin(angle) * way * reach * blast,
                  -math.cos(angle) * way * reach * blast,
                  0,
                )
                ..rotateZ(angle * widget.spin + lean)
                ..scaleByDouble(scale, scale, 1, 1),
          child: Opacity(
            opacity: _still
                ? 1
                : (age / _solid).clamp(0.0, 1.0) * math.min(1, blast * 2),
            child: ImageFiltered(
              enabled: soft > 0.1,
              imageFilter: ui.ImageFilter.blur(
                sigmaX: soft,
                sigmaY: soft,
                tileMode: TileMode.decal,
              ),
              child: card,
            ),
          ),
        ),
      ));
    }
    // The closest card goes on top.
    shown.sort((a, b) => a.$1.compareTo(b.$1));
    return [for (final (_, card) in shown) card];
  }

  Widget _picture(int index, double width, double height) {
    final corner = BorderRadius.all(
      Radius.elliptical(
        width * widget.radius / 100,
        height * widget.radius / 100,
      ),
    );
    Widget picture = Image(
      image: widget.images[index],
      width: width,
      height: height,
      fit: BoxFit.cover,
      gaplessPlayback: true,
      excludeFromSemantics: true,
      errorBuilder: (_, _, _) => SizedBox(width: width, height: height),
    );
    if (widget.grayscale > 0) {
      picture = ColorFiltered(
        colorFilter: _gray(widget.grayscale.clamp(0.0, 1.0)),
        child: picture,
      );
    }
    return Container(
      width: width,
      height: height,
      decoration: widget.shadow > 0
          ? BoxDecoration(
              borderRadius: corner,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: widget.shadow * 0.6),
                  blurRadius: width / 6,
                  spreadRadius: -width / 30,
                  offset: Offset(0, width / 15),
                ),
              ],
            )
          : null,
      foregroundDecoration: widget.border > 0
          ? BoxDecoration(
              borderRadius: corner,
              border: Border.all(
                color: widget.borderColor,
                width: widget.border,
              ),
            )
          : null,
      child: ClipRRect(borderRadius: corner, child: picture),
    );
  }

  static double _easeOut(double p) =>
      1 - math.pow(1 - p.clamp(0.0, 1.0), 3).toDouble();

  /// How far in something is that starts [delay] of the intro late.
  double _arrived(double delay) {
    final intro = widget.intro.inMicroseconds / 1000;
    return _still || intro <= 0 ? 1 : _easeOut(_time / intro - delay);
  }

  Widget _appear(double delay, Widget child) {
    final e = _arrived(delay);
    final soft = (1 - e) * 16;
    return Opacity(
      opacity: e,
      child: switch (widget.reveal) {
        HatoomReveal.fade => child,
        HatoomReveal.blur => ImageFiltered(
          enabled: soft > 0.1,
          imageFilter: ui.ImageFilter.blur(
            sigmaX: soft,
            sigmaY: soft,
            tileMode: TileMode.decal,
          ),
          child: child,
        ),
        _ => Transform.translate(offset: Offset(0, (1 - e) * 12), child: child),
      },
    );
  }

  Widget _title(Size size) {
    final fontSize = math.min(widget.titleSize, size.width * 0.12);
    final text = widget.uppercase ? Tom.caps(widget.title) : widget.title;
    final style = TextStyle(
      fontSize: fontSize,
      height: 1.05,
      fontWeight: FontWeight.w500,
      letterSpacing: fontSize * -0.03,
      color: widget.onColor,
      decoration: TextDecoration.none,
    ).merge(widget.titleStyle);

    final byLetter = widget.reveal == HatoomReveal.letters;
    if (!byLetter && widget.reveal != HatoomReveal.words) {
      return _appear(0, Text(text, textAlign: TextAlign.center, style: style));
    }

    // Each piece fades in a little after the one before. It stays one line of
    // text throughout, so it wraps as usual and joined scripts stay joined.
    final pieces = byLetter && !_joined.hasMatch(text)
        ? text.characters.toList()
        : [for (final m in RegExp(r'\S+\s*').allMatches(text)) m[0]!];
    final last = math.max(1, pieces.length - 1);
    final intro = widget.intro.inMicroseconds / 1000;
    final ink = style.color ?? widget.onColor;
    return Text.rich(
      TextSpan(
        children: [
          for (final (i, piece) in pieces.indexed)
            TextSpan(
              text: piece,
              style: TextStyle(
                color: ink.withValues(
                  alpha:
                      ink.a *
                      (_still || intro <= 0
                          ? 1
                          : _easeOut((_time / intro - 0.6 * i / last) / 0.4)),
                ),
              ),
            ),
        ],
      ),
      textAlign: TextAlign.center,
      style: style,
      semanticsLabel: text,
    );
  }

  Widget _words(Size size) {
    final small = TextStyle(
      fontSize: widget.textSize,
      height: 1.35,
      fontWeight: FontWeight.w400,
      color: widget.onColor,
      decoration: TextDecoration.none,
    );
    final pill =
        widget.buttonColor ?? Color.lerp(widget.color, widget.onColor, 0.12)!;
    final onPill = widget.onButton ?? widget.onColor;
    // Only the button takes taps. Everything else lets them through to a card.
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 56),
      child: Align(
        alignment: widget.place,
        // In a short box the words shrink to fit.
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: math.max(0, size.width - 48)),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (widget.kicker.isNotEmpty)
                  IgnorePointer(
                    child: _appear(
                      0,
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Text(
                          widget.kicker,
                          textAlign: TextAlign.center,
                          style: small,
                        ),
                      ),
                    ),
                  ),
                if (widget.title.isNotEmpty) IgnorePointer(child: _title(size)),
                if (widget.subtitle.isNotEmpty)
                  IgnorePointer(
                    child: _appear(
                      0.25,
                      Padding(
                        padding: const EdgeInsets.only(top: 16),
                        child: Text(
                          widget.subtitle,
                          textAlign: TextAlign.center,
                          style: small,
                        ),
                      ),
                    ),
                  ),
                if (widget.button.isNotEmpty)
                  _appear(
                    0.5,
                    Padding(
                      padding: const EdgeInsets.only(top: 24),
                      child: TextButton(
                        onPressed: widget.onButtonPressed,
                        style: TextButton.styleFrom(
                          foregroundColor: onPill,
                          disabledForegroundColor: onPill,
                          backgroundColor: pill,
                          disabledBackgroundColor: pill,
                          padding: EdgeInsets.symmetric(
                            horizontal: widget.textSize * 1.2,
                          ),
                          minimumSize: Size(0, widget.textSize * 2.3),
                          shape: const StadiumBorder(),
                          textStyle: TextStyle(
                            fontSize: widget.textSize,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        child: Text(widget.button),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _labels() {
    final (left, middle, right) = widget.labels;
    final quiet = (widget.labelColor ?? widget.onColor).withValues(
      alpha: widget.labelOpacity,
    );
    Widget label(String text, TextAlign align, Color color) => Expanded(
      child: Text(
        Tom.caps(text),
        textAlign: align,
        style: Tom.label(color: color, size: widget.labelSize),
      ),
    );
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        label(left, TextAlign.left, quiet),
        label(middle, TextAlign.center, quiet),
        label(right, TextAlign.right, widget.yearColor ?? widget.onColor),
      ],
    );
  }
}

/// A card that can be tapped, clicked, or reached with the keyboard.
class _Tappable extends StatefulWidget {
  const _Tappable({
    required this.label,
    required this.color,
    required this.enabled,
    required this.onTap,
    required this.onHover,
    required this.child,
  });

  final String label;
  final Color color;
  final bool enabled;
  final VoidCallback onTap;
  final ValueChanged<bool>? onHover;
  final Widget child;

  @override
  State<_Tappable> createState() => _TappableState();
}

class _TappableState extends State<_Tappable> {
  bool _focused = false;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: widget.label,
      onTap: widget.onTap,
      excludeSemantics: true,
      child: FocusableActionDetector(
        enabled: widget.enabled,
        mouseCursor: SystemMouseCursors.click,
        onShowHoverHighlight: widget.onHover,
        onShowFocusHighlight: (on) {
          setState(() => _focused = on);
          widget.onHover?.call(on);
        },
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) {
              widget.onTap();
              return null;
            },
          ),
        },
        child: GestureDetector(
          onTap: widget.enabled ? widget.onTap : null,
          child: DecoratedBox(
            position: DecorationPosition.foreground,
            decoration: BoxDecoration(
              border: _focused
                  ? Border.all(color: widget.color, width: 3)
                  : null,
            ),
            child: widget.child,
          ),
        ),
      ),
    );
  }
}

/// Letters in these scripts join up, so they are never pulled apart.
final RegExp _joined = RegExp('[\u0600-\u08ff\ufb50-\ufeff]');

/// The same black and white as the web's `grayscale()`.
ColorFilter _gray(double amount) {
  final s = 1 - amount;
  const r = 0.2126, g = 0.7152, b = 0.0722;
  return ColorFilter.matrix([
    r + (1 - r) * s, g - g * s, b - b * s, 0, 0, //
    r - r * s, g + (1 - g) * s, b - b * s, 0, 0, //
    r - r * s, g - g * s, b + (1 - b) * s, 0, 0, //
    0, 0, 0, 1, 0,
  ]);
}

/// The same fixed number from 0 to 1 for each card as the web edition, so both
/// lean the same way.
final List<int> _shuffled = () {
  final p = List<int>.generate(256, (i) => i);
  var s = 7;
  for (var i = 255; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 0x100000000;
    final j = s % (i + 1);
    final swap = p[i];
    p[i] = p[j];
    p[j] = swap;
  }
  return p;
}();

double _random(int i) => _shuffled[_shuffled[_shuffled[i % 256]]] / 255;
