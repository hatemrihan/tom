import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'tom_style.dart';

/// A fashion teaser: the name rises in letter by letter, the photo opens in the
/// middle and pushes two labels apart, then it grows to fill the frame and the
/// person steps in front of the name. Every frame is worked out from the time.
class CollectionTeaser extends StatefulWidget {
  const CollectionTeaser({
    super.key,
    required this.image,
    this.cutout,
    this.name = 'TOM',
    this.left = 'FW26',
    this.right = 'Collection',
    this.bottomLeft = '',
    this.bottomRight = '',
    this.color = const Color(0xFFFFFFFF),
    this.onColor = const Color(0xFF000000),
    this.onPhoto = const Color(0xFFFFFFFF),
    this.nameWeight = FontWeight.w900,
    this.nameFont,
    this.labelSize = 2,
    this.photoSize = 49,
    this.grayscale = 1,
    this.delay = const Duration(milliseconds: 180),
    this.rise = const Duration(milliseconds: 1400),
    this.open = const Duration(milliseconds: 1200),
    this.hold = Duration.zero,
    this.fill = const Duration(milliseconds: 1600),
    this.rest = const Duration(milliseconds: 800),
    this.loop = true,
  });

  /// The photo, or a film. Give an [Image] `fit: BoxFit.cover`,
  /// and an `alignment` near the top if the frame is wide.
  final Widget image;

  /// The same photo with only the person left in it, on a clear background. It
  /// stands in front of the name.
  final Widget? cutout;

  /// Set as wide as the frame. Rises in letter by letter.
  final String name;

  /// The two labels the photo pushes apart.
  final String left;
  final String right;

  /// The two labels in the bottom corners.
  final String bottomLeft;
  final String bottomRight;

  /// Colour of the background.
  final Color color;

  /// Colour of the name and the labels.
  final Color onColor;

  /// Colour of the bottom labels once the photo is behind them.
  final Color onPhoto;

  final FontWeight nameWeight;

  /// Font family of the name. The app's own when left out.
  final String? nameFont;

  /// Size of the labels, as a percentage of the shorter side.
  final double labelSize;

  /// Height of the photo while it is small, as a percentage of the frame.
  final double photoSize;

  /// How black and white the photo is, from 0 to 1.
  final double grayscale;

  /// How long only the labels show first.
  final Duration delay;

  /// How long the name takes to rise.
  final Duration rise;

  /// How long the photo takes to open.
  final Duration open;

  /// How long the photo stays small.
  final Duration hold;

  /// How long the photo takes to fill the frame.
  final Duration fill;

  /// How long it all stays at the end.
  final Duration rest;
  final bool loop;

  @override
  State<CollectionTeaser> createState() => _CollectionTeaserState();
}

class _CollectionTeaserState extends State<CollectionTeaser>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  bool _still = false;

  static double _ms(Duration d) => d.inMicroseconds / 1000;

  double get _nameAt => _ms(widget.delay);

  /// The photo starts to open while the name is still rising.
  double get _openAt => _nameAt + 220;
  double get _fillAt => _openAt + _ms(widget.open) + _ms(widget.hold);
  double get _total => _fillAt + _ms(widget.fill) + _ms(widget.rest);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(CollectionTeaser old) {
    super.didUpdateWidget(old);
    _play();
  }

  /// With animations turned off the finished poster stands still.
  void _play() {
    final length = Duration(microseconds: (_total * 1000).round());
    if (_still) {
      _clock.value = 1;
    } else if (_clock.duration != length || !_clock.isAnimating) {
      _clock.duration = length;
      if (widget.loop) {
        _clock.repeat();
      } else if (!_clock.isCompleted) {
        _clock.forward();
      }
    }
  }

  @override
  void dispose() {
    _clock.dispose();
    super.dispose();
  }

  static double _easeOut(double p) =>
      p >= 1 ? 1 : 1 - math.pow(2, -10 * math.max(0, p)).toDouble();

  /// How far a part that starts at [at] and takes [length] has come, from 0 to 1.
  static double _part(double t, double at, Duration length) =>
      ((t - at) / math.max(1, _ms(length))).clamp(0.0, 1.0);

  @override
  Widget build(BuildContext context) {
    final labels = [
      widget.name,
      widget.left,
      widget.right,
      widget.bottomLeft,
      widget.bottomRight,
    ];
    return Semantics(
      label: labels.where((l) => l.isNotEmpty).join(' '),
      excludeSemantics: true,
      child: ClipRect(
        child: ColoredBox(
          color: widget.color,
          child: LayoutBuilder(
            builder: (context, box) {
              final size = box.biggest;
              final name = _Name.fit(
                widget.name,
                DefaultTextStyle.of(context).style.merge(
                  TextStyle(
                    fontFamily: widget.nameFont,
                    fontWeight: widget.nameWeight,
                    color: widget.onColor,
                    letterSpacing: 0,
                    height: 1,
                    decoration: TextDecoration.none,
                  ),
                ),
                width: size.width - size.shortestSide * 0.04,
                tallest: size.height * 0.26,
              );
              // Built once, so the pictures are not made again for every frame.
              final photo = _toned(widget.image);
              final person = widget.cutout == null
                  ? null
                  : _toned(widget.cutout!);
              return AnimatedBuilder(
                animation: _clock,
                builder: (context, _) =>
                    _frame(_clock.value * _total, size, name, photo, person),
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _toned(Widget picture) {
    if (widget.grayscale <= 0) return picture;
    final g = widget.grayscale.clamp(0.0, 1.0);
    const r = 0.2126, n = 0.7152, b = 0.0722;
    return ColorFiltered(
      colorFilter: ColorFilter.matrix([
        r + (1 - r) * (1 - g), n * g, b * g, 0, 0, //
        r * g, n + (1 - n) * (1 - g), b * g, 0, 0, //
        r * g, n * g, b + (1 - b) * (1 - g), 0, 0, //
        0, 0, 0, 1, 0, //
      ]),
      child: picture,
    );
  }

  Widget _frame(double t, Size size, _Name name, Widget photo, Widget? person) {
    final unit = size.shortestSide / 100;
    final margin = unit * 2;
    // Quick to open and slow to settle.
    final opened = const Cubic(
      0.27,
      0,
      0.1,
      1,
    ).transform(_part(t, _openAt, widget.open));
    final grown = Curves.easeInOutQuart.transform(
      _part(t, _fillAt, widget.fill),
    );

    // The photo is always laid out as large as the frame. A window opens onto
    // it, and it grows from behind.
    double span(double small) => (small + (100 - small) * grown) * opened / 100;
    final window = _Window(
      span(widget.photoSize * 0.9),
      span(widget.photoSize),
    );
    final from = math.min(1.0, widget.photoSize * 1.18 / 100);
    Widget seen(Widget child) => ClipRect(
      clipper: window,
      child: Transform.scale(scale: from + (1 - from) * grown, child: child),
    );

    return Stack(
      fit: StackFit.expand,
      children: [
        _bottom(margin, _label(widget.onColor, unit)),
        seen(photo),
        Positioned(
          top: margin,
          left: margin,
          right: margin,
          height: name.height,
          child: _nameAtTime(t, name),
        ),
        if (person != null) seen(person),
        Padding(
          padding: EdgeInsets.symmetric(horizontal: margin),
          child: _sides(opened, _label(widget.onColor, unit)),
        ),
        // The bottom labels again, in the colour that reads on the photo, seen
        // only where the photo is.
        ClipRect(
          clipper: window,
          child: _bottom(margin, _label(widget.onPhoto, unit)),
        ),
      ],
    );
  }

  /// The edge the letters come out from climbs with them.
  Widget _nameAtTime(double t, _Name name) {
    final rise = math.max(1.0, _ms(widget.rise));
    final pace = math.min(45.0, 400 / math.max(1, name.letters.length));
    return Transform.translate(
      offset: Offset(
        0,
        (1 - _easeOut((t - _nameAt) / rise)) * 0.58 * name.style.fontSize!,
      ),
      child: ClipRect(
        clipper: const _Sides(),
        child: OverflowBox(
          alignment: Alignment.topCenter,
          maxHeight: double.infinity,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.start,
            textDirection: TextDirection.ltr,
            children: [
              for (final (i, letter) in name.letters.indexed)
                SizedBox(
                  width: name.widths[i],
                  child: Transform.translate(
                    offset: Offset(
                      0,
                      name.lift +
                          (1 -
                                  _easeOut(
                                    (t - _nameAt - i * pace) / (rise * 0.72),
                                  )) *
                              name.height,
                    ),
                    child: Text(
                      letter,
                      style: name.style,
                      softWrap: false,
                      overflow: TextOverflow.visible,
                      textScaler: TextScaler.noScaling,
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  TextStyle _label(Color color, double unit) => TextStyle(
    fontSize: math.max(0.1, widget.labelSize) * unit,
    height: 1,
    letterSpacing: 0,
    fontWeight: FontWeight.w400,
    fontFamily: 'monospace',
    fontFamilyFallback: const ['Menlo', 'Roboto Mono', 'Courier'],
    color: color,
    decoration: TextDecoration.none,
  );

  Text _text(String text, TextStyle style) => Text(
    Tom.caps(text),
    maxLines: 1,
    softWrap: false,
    textScaler: TextScaler.noScaling,
    style: style,
  );

  Widget _bottom(double margin, TextStyle style) => Align(
    alignment: Alignment.bottomCenter,
    child: Padding(
      padding: EdgeInsets.all(margin),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          _text(widget.bottomLeft, style),
          _text(widget.bottomRight, style),
        ],
      ),
    ),
  );

  /// The photo opens between the two labels and pushes them to the sides.
  Widget _sides(double opened, TextStyle style) => CustomMultiChildLayout(
    delegate: _Apart(opened, style.fontSize! * 0.6),
    children: [
      LayoutId(id: 0, child: _text(widget.left, style)),
      LayoutId(id: 1, child: _text(widget.right, style)),
    ],
  );
}

/// The name taken apart into letters, at the size that makes it fit.
class _Name {
  const _Name(this.letters, this.widths, this.style, this.height, this.lift);

  factory _Name.fit(
    String name,
    TextStyle style, {
    required double width,
    required double tallest,
  }) {
    // Joined scripts rise as one piece, because taking them apart would break the word.
    final joined = RegExp(r'[\u0600-\u08FF\u0900-\u097F\uFB50-\uFEFC]')
        .hasMatch(name);
    final letters = joined ? [name] : name.characters.toList();
    // Capitals and figures are cut right at the baseline. Anything else may reach below it.
    final tail = RegExp(r"[^\p{Lu}\p{N}\s.&'’!-]", unicode: true).hasMatch(name)
        ? 0.26
        : 0.0;
    const known = 100.0;
    var baseline = 0.0;
    double measure(String letter) {
      final painter = TextPainter(
        text: TextSpan(
          text: letter,
          style: style.copyWith(fontSize: known),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      baseline = painter.computeDistanceToActualBaseline(
        TextBaseline.alphabetic,
      );
      final width = painter.width;
      painter.dispose();
      return width / known;
    }

    // Letters sit closer together than usual.
    final widths = [
      for (final (i, letter) in letters.indexed)
        math.max(0.0, measure(letter) - (i < letters.length - 1 ? 0.035 : 0)),
    ];
    final total = widths.fold(0.0, (a, b) => a + b);
    final size = math.max(
      0.1,
      math.min(total > 0 ? width / total : 0.0, tallest / _cap),
    );
    return _Name(
      letters,
      [for (final w in widths) w * size],
      style.copyWith(fontSize: size),
      (_cap + _over * 2 + tail) * size,
      (_cap + _over - baseline / known) * size,
    );
  }

  /// How tall a capital is, in ems. Close to this in every common sans-serif.
  static const double _cap = 0.72;

  /// Room for round letters, which reach a little past the flat ones.
  static const double _over = 0.03;

  final List<String> letters;
  final List<double> widths;
  final TextStyle style;

  /// From just above a capital to just under the lowest letter.
  final double height;

  /// Moves the text so a capital sits inside [height].
  final double lift;
}

/// Two labels side by side in the middle, or out at the sides.
class _Apart extends MultiChildLayoutDelegate {
  _Apart(this.apart, this.gap);

  /// 0 is together, 1 is at the sides.
  final double apart;
  final double gap;

  @override
  void performLayout(Size size) {
    final loose = BoxConstraints.loose(size);
    final a = layoutChild(0, loose);
    final b = layoutChild(1, loose);
    final free = (size.width - a.width - b.width - gap) / 2 * (1 - apart);
    positionChild(0, Offset(free, (size.height - a.height) / 2));
    positionChild(
      1,
      Offset(size.width - free - b.width, (size.height - b.height) / 2),
    );
  }

  @override
  bool shouldRelayout(_Apart old) => old.apart != apart || old.gap != gap;
}

/// A window in the middle, as a share of the width and the height.
class _Window extends CustomClipper<Rect> {
  const _Window(this.width, this.height);

  final double width;
  final double height;

  @override
  Rect getClip(Size size) => Rect.fromCenter(
    center: size.center(Offset.zero),
    width: size.width * width,
    height: size.height * height,
  );

  @override
  bool shouldReclip(_Window old) => old.width != width || old.height != height;
}

/// Cuts only below, so accents and the sides stay whole.
class _Sides extends CustomClipper<Rect> {
  const _Sides();

  @override
  Rect getClip(Size size) =>
      Rect.fromLTRB(-size.width, -size.height, size.width * 2, size.height);

  @override
  bool shouldReclip(_Sides old) => false;
}
