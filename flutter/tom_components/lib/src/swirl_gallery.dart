import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'tom_style.dart';

/// Pictures spiral out from the centre, blurred while they are far away and
/// sharp as they come close, around a title and a button.
///
/// It fills the space it is given.
class SwirlGallery extends StatefulWidget {
  const SwirlGallery({
    super.key,
    required this.images,
    this.title = 'A whole new universe',
    this.subtitle = '',
    this.button = '',
    this.onButtonPressed,
    this.labels = const ('', '', ''),
    this.color = const Color(0xFFF5F5F4),
    this.onColor = const Color(0xFF1C1917),
    this.labelColor,
    this.labelOpacity = 0.6,
    this.yearColor,
    this.titleSize = 56,
    this.cardSize = 30,
    this.radius = 7,
    this.cards = 20,
    this.turn = const Duration(milliseconds: 6000),
    this.turns = 2,
    this.blur = 8,
    this.spin = 1,
    this.lean = 6,
    this.intro = const Duration(milliseconds: 900),
  });

  /// The pictures on the cards. They are cropped to a square.
  final List<ImageProvider> images;

  /// What is written in the middle.
  final String title;
  final String subtitle;

  /// Text of the button. Leave it empty for no button.
  final String button;
  final VoidCallback? onButtonPressed;

  /// Three small labels along the bottom: left, middle and right.
  final (String, String, String) labels;

  /// Colour of the background.
  final Color color;

  /// Colour of what is written on the background.
  final Color onColor;

  /// Colour of the left and middle labels. Same as [onColor] when left out.
  final Color? labelColor;

  /// How solid the left and middle labels are, from 0 to 1.
  final double labelOpacity;

  /// Colour of the label on the right. Same as [onColor] when left out.
  final Color? yearColor;

  /// Size of the title. It shrinks on narrow screens.
  final double titleSize;

  /// Size of a card as it leaves, as a percentage of the shorter side.
  final double cardSize;

  /// Roundness of the corners, as a percentage of the card.
  final double radius;

  /// How many cards are out at once, up to 24.
  final int cards;

  /// How long a card takes to go once around.
  final Duration turn;

  /// How tight the spiral is: the times a card goes around on its way out.
  final double turns;

  /// How blurred a card is at the centre, as a percentage of its size.
  final double blur;

  /// How much a card turns along the way, from 0 (stays upright) to 1
  /// (follows the spiral).
  final double spin;

  /// Each card also leans by its own fixed angle, up to this many degrees.
  final double lean;

  /// How long the title takes to fade in.
  final Duration intro;

  @override
  State<SwirlGallery> createState() => _SwirlGalleryState();
}

class _SwirlGalleryState extends State<SwirlGallery>
    with SingleTickerProviderStateMixin {
  /// Only its running time is read, so changing an option never restarts it.
  late final AnimationController _clock = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 1),
  );
  bool _still = false;

  static const int _maxCards = 24;

  /// Where a card starts, as a share of the way to the corner.
  static const double _start = 0.13;

  /// A card is sharp from this point of its life on, and fully there from the
  /// next.
  static const double _sharp = 0.5;
  static const double _solid = 0.35;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    if (_still) {
      _clock.stop();
    } else if (!_clock.isAnimating) {
      _clock.repeat();
    }
    _load();
  }

  @override
  void didUpdateWidget(SwirlGallery old) {
    super.didUpdateWidget(old);
    if (old.images != widget.images) _load();
  }

  /// Have every picture ready before its card comes out.
  void _load() {
    for (final image in widget.images) {
      precacheImage(image, context, onError: (_, _) {});
    }
  }

  @override
  void dispose() {
    _clock.dispose();
    super.dispose();
  }

  /// How long it has been playing, in ms.
  double get _time => _still
      ? 0
      : (_clock.lastElapsedDuration ?? Duration.zero).inMicroseconds / 1000;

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
                ExcludeSemantics(
                  child: RepaintBoundary(
                    child: AnimatedBuilder(
                      animation: _clock,
                      builder: (context, _) => Stack(
                        alignment: Alignment.center,
                        clipBehavior: Clip.none,
                        children: _cards(size),
                      ),
                    ),
                  ),
                ),
                AnimatedBuilder(
                  animation: _clock,
                  builder: (context, _) => _words(size),
                ),
                Positioned(left: 20, right: 20, bottom: 16, child: _labels()),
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
    final released = _time * out / life;
    final side = size.shortestSide * widget.cardSize / 100;
    // From the centre to just past a corner.
    final reach =
        math.sqrt(size.width * size.width + size.height * size.height) / 2 +
        side * 0.75;

    final shown = <(double, Widget)>[];
    for (var slot = 0; slot < slots; slot++) {
      final age = ((released + slot) % slots) / out;
      // Standing still, only the outer cards stay, so the title has room.
      if (age >= 1 || (_still && age < 0.45)) continue;
      final index = slot % count;
      final way = _start + (1 - _start) * math.pow(age, 1.25);
      final angle = -age * widget.turns * math.pi * 2;
      final lean = (_random(index) * 2 - 1) * widget.lean * math.pi / 180;
      final soft = _still
          ? 0.0
          : math.pow(1 - (age / _sharp).clamp(0.0, 1.0), 1.2) *
                widget.blur /
                100 *
                side;
      shown.add((
        age,
        Transform(
          key: ValueKey(slot),
          alignment: Alignment.center,
          transform:
              Matrix4.translationValues(
                  math.sin(angle) * way * reach,
                  -math.cos(angle) * way * reach,
                  0,
                )
                ..rotateZ(angle * widget.spin + lean)
                ..scaleByDouble(way, way, 1, 1),
          child: Opacity(
            opacity: _still ? 1 : (age / _solid).clamp(0.0, 1.0),
            child: ImageFiltered(
              enabled: soft > 0.1,
              imageFilter: ui.ImageFilter.blur(
                sigmaX: soft,
                sigmaY: soft,
                tileMode: TileMode.decal,
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(side * widget.radius / 100),
                child: Image(
                  image: widget.images[index],
                  width: side,
                  height: side,
                  fit: BoxFit.cover,
                  gaplessPlayback: true,
                  errorBuilder: (_, _, _) =>
                      SizedBox(width: side, height: side),
                ),
              ),
            ),
          ),
        ),
      ));
    }
    // The closest card goes on top.
    shown.sort((a, b) => a.$1.compareTo(b.$1));
    return [for (final (_, card) in shown) card];
  }

  Widget _appear(double delay, Widget child) {
    final intro = widget.intro.inMicroseconds / 1000;
    final p = _still || intro <= 0
        ? 1.0
        : ((_time - delay * intro) / intro).clamp(0.0, 1.0);
    final e = 1 - math.pow(1 - p, 3).toDouble();
    return Opacity(
      opacity: e,
      child: Transform.translate(offset: Offset(0, (1 - e) * 12), child: child),
    );
  }

  Widget _words(Size size) {
    final fontSize = math.min(widget.titleSize, size.width * 0.12);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (widget.title.isNotEmpty)
            _appear(
              0,
              Text(
                widget.title,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: fontSize,
                  height: 1.05,
                  fontWeight: FontWeight.w500,
                  letterSpacing: fontSize * -0.03,
                  color: widget.onColor,
                  decoration: TextDecoration.none,
                ),
              ),
            ),
          if (widget.subtitle.isNotEmpty)
            _appear(
              0.25,
              Padding(
                padding: const EdgeInsets.only(top: 16),
                child: Text(
                  widget.subtitle,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 13,
                    height: 1.35,
                    fontWeight: FontWeight.w400,
                    color: widget.onColor,
                    decoration: TextDecoration.none,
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
                    foregroundColor: widget.onColor,
                    disabledForegroundColor: widget.onColor,
                    backgroundColor: _pill,
                    disabledBackgroundColor: _pill,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    minimumSize: const Size(0, 30),
                    shape: const StadiumBorder(),
                    textStyle: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  child: Text(widget.button),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Color get _pill => Color.lerp(widget.color, widget.onColor, 0.12)!;

  Widget _labels() {
    final (left, middle, right) = widget.labels;
    final quiet = (widget.labelColor ?? widget.onColor).withValues(
      alpha: widget.labelOpacity,
    );
    Widget label(String text, TextAlign align, Color color) => Expanded(
      child: Text(
        Tom.caps(text),
        textAlign: align,
        style: Tom.label(color: color),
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
