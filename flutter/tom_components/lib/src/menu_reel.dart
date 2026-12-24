import 'dart:math' as math;

import 'package:flutter/material.dart';

/// One screen of a [MenuReel].
class MenuReelItem {
  const MenuReelItem({required this.name, this.picture, this.color});

  /// Repeated behind the picture. It breaks into lines by itself, or where you
  /// put a new line.
  final String name;

  /// Best with no background. Give an [Image] `fit: BoxFit.contain`.
  final Widget? picture;

  /// Colour of this one screen.
  final Color? color;
}

/// A tagline, then a screen for each product with its name repeated behind it.
/// Each screen slides up and uncovers the next, which is already standing there.
/// Every frame is worked out from the time.
class MenuReel extends StatefulWidget {
  const MenuReel({
    super.key,
    required this.items,
    this.tagline = const [],
    this.left = '',
    this.right = '',
    this.font,
    this.fontWeight,
    this.color = const Color(0xFF0C1493),
    this.altColor = const Color(0xFF0B1B95),
    this.onColor = const Color(0xFFFFFFFF),
    this.paper = const Color(0xFFFFFFFF),
    this.ink = const Color(0xFF0C1493),
    this.taglineSize = 15,
    this.footerSize = 2.9,
    this.margin = 9.2,
    this.nameSize = 13.6,
    this.rowGap = 43,
    this.columnGap = 69,
    this.pictureSize = 69,
    this.pictureY = 5,
    this.drift = 13.5,
    this.turn = 24,
    this.travel = 182.5,
    this.intro = const Duration(milliseconds: 1350),
    this.every = const Duration(milliseconds: 1280),
    this.push = const Duration(milliseconds: 1060),
    this.rest = const Duration(milliseconds: 300),
    this.loop = true,
  });

  final List<MenuReelItem> items;

  /// The opening words. They come in pairs, one line after the other.
  final List<String> tagline;

  /// Small words at the bottom of the opening. A new line in the text is a new
  /// line there.
  final String left;
  final String right;

  /// Font family of the tagline and the names. A heavy one suits it. The app's
  /// own when left out.
  final String? font;

  /// Thickness of those words. The heaviest when [font] is left out, otherwise
  /// the font as it is drawn.
  final FontWeight? fontWeight;

  /// The screens take turns between these two colours.
  final Color color;
  final Color altColor;

  /// Colour of the names.
  final Color onColor;

  /// Colour of the opening and the end.
  final Color paper;

  /// Colour of the words on the opening.
  final Color ink;

  /// Size of the tagline. This, [footerSize] and [margin] are percentages of the
  /// shorter side.
  final double taglineSize;
  final double footerSize;
  final double margin;

  /// Size of the names. A long one is made to fit. This and the sizes below are
  /// percentages of the width, or of 4/5 of the height in a wide frame.
  final double nameSize;

  /// From one row of names to the next.
  final double rowGap;

  /// From one column of names to the next.
  final double columnGap;
  final double pictureSize;

  /// How far below the middle the picture sits.
  final double pictureY;

  /// How far the names slide in a second. Negative goes up.
  final double drift;

  /// How far a picture turns while it is on screen, in degrees. For a film that
  /// turns by itself, use 0.
  final double turn;

  /// How far a screen slides, as a percentage of the shorter side. Never less
  /// than out of the frame.
  final double travel;

  /// How long the opening shows before it leaves.
  final Duration intro;

  /// Time between one screen leaving and the next.
  final Duration every;

  /// How long a screen takes to leave.
  final Duration push;

  /// How long the empty screen stays at the end.
  final Duration rest;
  final bool loop;

  @override
  State<MenuReel> createState() => _MenuReelState();
}

class _MenuReelState extends State<MenuReel>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  bool _still = false;

  static double _ms(Duration d) => d.inMicroseconds / 1000;
  double _pushAt(int i) => _ms(widget.intro) + i * _ms(widget.every);
  double _lineAt(int i) => 67 + i * 67 + (i ~/ 2) * 500;
  double get _total =>
      _pushAt(widget.items.length) + _ms(widget.push) + _ms(widget.rest);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(MenuReel old) {
    super.didUpdateWidget(old);
    _play();
  }

  /// With animations turned off the first product stands still.
  void _play() {
    final length = Duration(microseconds: (_total * 1000).round());
    if (_still) {
      _clock.stop();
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

  /// Arabic and Hebrew are set from the right.
  static final _rightToLeft = RegExp(
    r'^[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]',
  );
  static TextDirection _directionOf(String text) =>
      _rightToLeft.hasMatch(text) ? TextDirection.rtl : TextDirection.ltr;

  /// Every screen leaves on one curve.
  static const _curve = Cubic(0.55, 0.08, 0.1, 0.83);

  /// Seven rows and five columns cover any frame, from a tall phone to a wide
  /// screen.
  static const _rows = [-3, -2, -1, 0, 1, 2, 3];

  /// Each column: its place, how far it is moved down (in rows), and how fast it
  /// slides.
  static const _columns = [
    (-2, 1 / 3, 0.9),
    (-1, 0.0, 2.0),
    (0, 0.0, 1.0),
    (1, 1 / 3, 0.9),
    (2, 0.0, 2.0),
  ];

  @override
  Widget build(BuildContext context) => Semantics(
    label: [
      widget.tagline.join(' '),
      widget.left.replaceAll('\n', ' '),
      widget.right.replaceAll('\n', ' '),
      for (final item in widget.items) item.name.replaceAll('\n', ' '),
    ].where((s) => s.isNotEmpty).join('. '),
    excludeSemantics: true,
    child: ClipRect(
      child: ColoredBox(
        color: widget.paper,
        child: LayoutBuilder(
          builder: (context, box) {
            final size = box.biggest;
            final base = DefaultTextStyle.of(context).style.merge(
              const TextStyle(
                leadingDistribution: TextLeadingDistribution.even,
                decoration: TextDecoration.none,
              ),
            );
            final short = size.shortestSide / 100;
            final unit = math.min(size.width, size.height * 0.8) / 100;
            final tagline = _fit(
              base.copyWith(color: widget.ink),
              widget.tagline.join('\n').toUpperCase(),
              widget.taglineSize * short,
              Size(
                size.width - widget.margin * 2 * short,
                size.height - (widget.margin * 2 + 12) * short,
              ),
              wraps: false,
            );
            final names = [
              for (final item in widget.items)
                _fit(
                  base.copyWith(color: widget.onColor),
                  item.name.toUpperCase(),
                  widget.nameSize * unit,
                  Size(
                    widget.columnGap * 0.88 * unit,
                    widget.rowGap * 0.6 * unit,
                  ),
                ),
            ];
            final opening = _opening(base, tagline, short);
            // The names never change, so each pattern is drawn once and moved.
            final columns = [
              for (final (i, item) in widget.items.indexed)
                RepaintBoundary(child: _column(item, names[i], unit)),
            ];
            return AnimatedBuilder(
              animation: _clock,
              builder: (context, _) => _frame(
                _still
                    ? _pushAt(0) + (_ms(widget.push) + _ms(widget.every)) / 2
                    : _clock.value * _total,
                size,
                opening,
                columns,
                unit,
                short,
              ),
            );
          },
        ),
      ),
    ),
  );

  /// Words that are too long are set smaller until they fit their place.
  TextStyle _fit(
    TextStyle base,
    String text,
    double em,
    Size room, {
    bool wraps = true,
  }) {
    // Arabic letters join, so they are not pulled together, and the lines need
    // more air.
    final joined = text.contains(RegExp(r'[\u0600-\u08FF]'));
    TextStyle at(double em) => base.copyWith(
      fontFamily: widget.font,
      fontWeight:
          widget.fontWeight ??
          (widget.font == null ? FontWeight.w900 : FontWeight.w400),
      fontSize: em,
      letterSpacing: joined ? 0 : -0.01 * em,
      height: joined ? 1.2 : 0.86,
    );
    final painter = TextPainter(textDirection: _directionOf(text));
    for (var i = 0; i < 80 && em > 1; i++) {
      final style = at(em);
      painter
        ..text = TextSpan(text: text, style: style)
        ..layout(maxWidth: wraps ? math.max(1, room.width) : double.infinity);
      final tall = painter.height;
      var widest = wraps ? 0.0 : painter.width;
      if (wraps) {
        for (final word in text.split(RegExp(r'\s+'))) {
          painter
            ..text = TextSpan(text: word, style: style)
            ..layout();
          widest = math.max(widest, painter.width);
        }
      }
      if (tall <= room.height && widest <= room.width) break;
      em *= 0.97;
    }
    painter.dispose();
    return at(em);
  }

  Widget _small(TextStyle base, String text, double short) => Text(
    text.toUpperCase(),
    textDirection: _directionOf(text),
    textScaler: TextScaler.noScaling,
    style: base.copyWith(
      color: widget.ink,
      fontSize: widget.footerSize * short,
      fontWeight: FontWeight.w600,
      letterSpacing: 0,
      height: 1.1,
    ),
  );

  Widget Function(double t) _opening(
    TextStyle base,
    TextStyle style,
    double short,
  ) {
    final lines = [
      for (final line in widget.tagline)
        Text(
          line.toUpperCase(),
          style: style,
          softWrap: false,
          overflow: TextOverflow.visible,
          textScaler: TextScaler.noScaling,
        ),
    ];
    final foot = Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Flexible(child: _small(base, widget.left, short)),
        SizedBox(width: 5 * short),
        Flexible(child: _small(base, widget.right, short)),
      ],
    );
    return (t) => Padding(
      padding: EdgeInsets.all(widget.margin * short),
      child: Stack(
        fit: StackFit.expand,
        clipBehavior: Clip.none,
        children: [
          Positioned(
            left: 0,
            right: 0,
            top: 0,
            child: Directionality(
              textDirection: _directionOf(widget.tagline.join(' ')),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  for (final (i, line) in lines.indexed)
                    Opacity(
                      opacity: t < _lineAt(i) ? 0 : 1,
                      child: Transform.translate(
                        offset: Offset(
                          0,
                          style.fontSize! *
                              0.32 *
                              math.pow(
                                2,
                                -10 * math.max(0, t - _lineAt(i)) / 920,
                              ),
                        ),
                        child: line,
                      ),
                    ),
                ],
              ),
            ),
          ),
          Positioned(left: 0, right: 0, bottom: 0, child: foot),
        ],
      ),
    );
  }

  /// One column: the name, seven times.
  Widget _column(MenuReelItem item, TextStyle style, double unit) => Column(
    mainAxisSize: MainAxisSize.min,
    children: [
      for (final _ in _rows)
        SizedBox(
          width: widget.columnGap * unit,
          height: widget.rowGap * unit,
          child: Center(
            child: SizedBox(
              width: widget.columnGap * 0.88 * unit,
              child: Text(
                item.name.toUpperCase(),
                style: style,
                textAlign: TextAlign.center,
                textDirection: _directionOf(item.name),
                textScaler: TextScaler.noScaling,
              ),
            ),
          ),
        ),
    ],
  );

  Widget _frame(
    double t,
    Size size,
    Widget Function(double t) opening,
    List<Widget> columns,
    double unit,
    double short,
  ) {
    final count = widget.items.length;
    final push = math.max(1.0, _ms(widget.push));
    final every = _ms(widget.every);
    final pushed = [
      for (var i = 0; i <= count; i++)
        _curve.transform(((t - _pushAt(i)) / push).clamp(0.0, 1.0)),
    ];
    // Each screen is a little longer than the frame.
    final tall = size.height + 5 * short;
    final far = math.max(widget.travel * short, tall);

    /// Kept alive when out of sight, so films are ready when their turn comes.
    Widget screen(int i, Color color, Widget child) => Positioned(
      left: 0,
      right: 0,
      top: -far * pushed[i],
      height: tall,
      child: Visibility(
        visible: (i == 0 || pushed[i - 1] > 0) && pushed[i] < 1,
        maintainState: true,
        // The rows of names go on past the edge, so each screen is cut to its size.
        child: ClipRect(
          child: ColoredBox(
            color: color,
            child: Align(
              alignment: Alignment.topCenter,
              child: SizedBox.fromSize(size: size, child: child),
            ),
          ),
        ),
      ),
    );

    // They lie in a pile, the opening on top.
    return Stack(
      fit: StackFit.expand,
      clipBehavior: Clip.hardEdge,
      children: [
        for (var i = count - 1; i >= 0; i--)
          screen(
            i + 1,
            widget.items[i].color ?? (i.isOdd ? widget.altColor : widget.color),
            _screen(
              widget.items[i],
              columns[i],
              // The names are in the middle of their slide halfway through the
              // screen's time.
              widget.drift * (t - _pushAt(i) - (push + every) / 2) / 1000,
              ((t - _pushAt(i)) / (push + every)).clamp(0.0, 1.0),
              unit,
            ),
          ),
        screen(0, widget.paper, opening(t)),
      ],
    );
  }

  Widget _screen(
    MenuReelItem item,
    Widget column,
    double slid,
    double part,
    double unit,
  ) => Stack(
    fit: StackFit.expand,
    children: [
      for (final (place, down, speed) in _columns)
        OverflowBox(
          minWidth: 0,
          minHeight: 0,
          maxWidth: double.infinity,
          maxHeight: double.infinity,
          child: Transform.translate(
            offset: Offset(
              place * widget.columnGap * unit,
              _wrap(down * widget.rowGap + slid * speed) * unit,
            ),
            child: column,
          ),
        ),
      if (item.picture != null)
        OverflowBox(
          minWidth: 0,
          minHeight: 0,
          maxWidth: double.infinity,
          maxHeight: double.infinity,
          child: Transform(
            alignment: Alignment.center,
            transform: Matrix4.translationValues(0, widget.pictureY * unit, 0)
              ..multiply(
                Matrix4.identity()
                  ..setEntry(3, 2, -1 / (200 * unit))
                  ..rotateY(widget.turn * (0.5 - part) * math.pi / 180),
              ),
            filterQuality: FilterQuality.medium,
            child: SizedBox.square(
              dimension: widget.pictureSize * unit,
              child: item.picture,
            ),
          ),
        ),
    ],
  );

  /// The rows are all the same, so a column can slide forever by going back one
  /// row at a time.
  double _wrap(double y) =>
      y - (y / widget.rowGap).roundToDouble() * widget.rowGap;
}
