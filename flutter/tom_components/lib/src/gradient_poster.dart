import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

/// A poster that plays: a soft, grainy gradient, a headline that lands word by
/// word, and columns that rise from under rules as they are drawn. Then it all
/// leaves the way it came. Every frame is worked out from the time.
class GradientPoster extends StatefulWidget {
  const GradientPoster({
    super.key,
    required this.title,
    this.columns = const [],
    this.colors = const [
      Color(0xFFF02FA5),
      Color(0xFFFC6E73),
      Color(0xFFFFC4A3),
      Color(0xFFFFBE44),
    ],
    this.picture,
    this.paper = const Color(0xFFFFFFFF),
    this.ink = const Color(0xFF000000),
    this.gradientSize = 100,
    this.gradientX = 0,
    this.gradientY = 0,
    this.gradientAngle = 0,
    this.softness = 1,
    this.grain = 0.21,
    this.grainSize = 0.14,
    this.wander = 0,
    this.font,
    this.weight = FontWeight.w400,
    this.uppercase = true,
    this.titleSize = 11.1,
    this.textSize = 2.96,
    this.tracking = -0.02,
    this.leading = 0.8,
    this.margin = 9.26,
    this.gap = 7.4,
    this.rule = 0.185,
    this.wordEvery = const Duration(milliseconds: 150),
    this.delay = const Duration(milliseconds: 100),
    this.columnEvery = const Duration(milliseconds: 200),
    this.lineEvery = const Duration(milliseconds: 100),
    this.draw = const Duration(milliseconds: 800),
    this.rise = const Duration(milliseconds: 600),
    this.stay = const Duration(milliseconds: 1710),
    this.leave = const Duration(milliseconds: 400),
    this.rest = const Duration(milliseconds: 310),
    this.loop = true,
  });

  /// The headline. It comes and goes word by word. A new line in the text is a
  /// new line on the poster.
  final String title;

  /// The columns at the bottom, each a list of lines under a rule.
  final List<List<String>> columns;

  /// The colours of the gradient, from top to bottom. As many as you like.
  final List<Color> colors;

  /// Your own photo or film in place of the gradient. Give an [Image]
  /// `fit: BoxFit.cover`.
  final Widget? picture;

  /// Colour of the background.
  final Color paper;

  /// Colour of the words and the rules.
  final Color ink;

  /// Size of the gradient, as a percentage of its own.
  final double gradientSize;

  /// Moves the gradient sideways, as a percentage of the frame.
  final double gradientX;

  /// Moves the gradient down, as a percentage of the frame.
  final double gradientY;

  /// Turns the gradient, in degrees.
  final double gradientAngle;

  /// How soft its edges are. 1 is as designed, 0 is sharp.
  final double softness;

  /// How much grain there is, from 0 to 1. It shows on the colours, not on pure
  /// black or white.
  final double grain;

  /// How coarse the grain is.
  final double grainSize;

  /// How far the gradient wanders while it plays. It ends where it began.
  /// 0 stands still.
  final double wander;

  /// Font family of all the words. The app's own when left out.
  final String? font;
  final FontWeight weight;

  /// Set everything in capitals.
  final bool uppercase;

  /// Size of the headline. This and the sizes below are percentages of the
  /// shorter side. Words that are too long are made to fit.
  final double titleSize;

  /// Size of the columns.
  final double textSize;

  /// Space between the letters, in ems.
  final double tracking;

  /// Distance between the lines of the headline, as a share of its size.
  final double leading;
  final double margin;

  /// Space between the columns.
  final double gap;

  /// Thickness of the rules.
  final double rule;

  /// Time between one word of the headline and the next.
  final Duration wordEvery;

  /// How long before the first column starts.
  final Duration delay;

  /// Time between one column and the next.
  final Duration columnEvery;

  /// Time between one line and the next.
  final Duration lineEvery;

  /// How long a rule takes to draw.
  final Duration draw;

  /// How long a line takes to rise.
  final Duration rise;

  /// How long the finished poster stays.
  final Duration stay;

  /// How quickly it all leaves. With [Duration.zero] it does not leave.
  final Duration leave;

  /// How long only the gradient shows before it starts again.
  final Duration rest;
  final bool loop;

  @override
  State<GradientPoster> createState() => _GradientPosterState();
}

class _GradientPosterState extends State<GradientPoster>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  bool _still = false;
  ui.Image? _noise = _Grain.image;

  static double _ms(Duration d) => d.inMicroseconds / 1000;

  String _case(String text) => widget.uppercase ? text.toUpperCase() : text;

  List<List<String>> get _lines => [
    for (final line in widget.title.split('\n'))
      if (line.trim().isNotEmpty) _case(line).trim().split(RegExp(r'\s+')),
  ];

  int get _words => _lines.fold(0, (n, line) => n + line.length);
  bool get _leaves => widget.leave > Duration.zero;

  /// Everything leaves faster than it came.
  double get _pace => _ms(widget.leave) / 400;
  double _columnAt(int i) => _ms(widget.delay) + i * _ms(widget.columnEvery);
  double get _settledAt => [
    0.0,
    (_words - 1) * _ms(widget.wordEvery),
    for (final (i, column) in widget.columns.indexed)
      _columnAt(i) +
          math.max(
            _ms(widget.draw),
            (column.length - 1) * _ms(widget.lineEvery) + _ms(widget.rise),
          ),
  ].reduce(math.max);
  double get _leaveAt => _settledAt + _ms(widget.stay);
  double _wordOut(int i) => _leaveAt + (275 + i * 50) * _pace;
  double _columnOut(int i) => _leaveAt + i * 100 * _pace;
  double get _total => math.max(
    1,
    _leaves
        ? _ms(widget.rest) +
              [
                _leaveAt,
                if (_words > 0) _wordOut(_words - 1),
                for (final (i, column) in widget.columns.indexed)
                  _columnOut(i) +
                      math.max(480, (column.length - 1) * 50 + 300) * _pace,
              ].reduce(math.max)
        : _leaveAt,
  );

  @override
  void initState() {
    super.initState();
    if (_noise == null) {
      _Grain.make((image) {
        if (mounted) setState(() => _noise = image);
      });
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(GradientPoster old) {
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

  /// Arabic letters join, so they are not pulled together, and the lines need
  /// more air.
  static bool _joins(String text) => text.contains(RegExp(r'[\u0600-\u08FF]'));
  static final _rightToLeft = RegExp(
    r'^[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]',
  );

  TextStyle _style(TextStyle base, String text, double size, double leading) =>
      base.copyWith(
        fontSize: size,
        height: _joins(text) ? 1.25 : leading,
        letterSpacing: _joins(text) ? 0 : widget.tracking * size,
      );

  /// Words that are too long are set smaller: first the columns, until no line
  /// runs into the next one, then the headline, in the room that is left.
  (double, double) _fit(TextStyle base, Size size, TextDirection direction) {
    final unit = size.shortestSide / 100;
    final inside = math.max(1.0, size.width - widget.margin * 2 * unit);
    final painter = TextPainter(textDirection: direction);
    Size measure(
      String text,
      TextStyle style, [
      double wide = double.infinity,
    ]) {
      painter
        ..text = TextSpan(text: text, style: style)
        ..layout(maxWidth: wide);
      return painter.size;
    }

    var small = widget.textSize * unit;
    var block = 0.0;
    final count = widget.columns.length;
    if (count > 0) {
      final gap = widget.gap * unit;
      final wide = math.max(1.0, (inside - gap * (count - 1)) / count);
      for (var tries = 0; tries < 12; tries++) {
        var over = 0.0;
        block = 0;
        for (final (i, column) in widget.columns.indexed) {
          var height = widget.rule * unit + small * 0.53;
          for (final line in column) {
            final text = _case(line);
            final box = measure(text, _style(base, text, small, 1));
            height += box.height;
            over = math.max(
              over,
              box.width / (wide + (i < count - 1 ? gap * 0.7 : 0)),
            );
          }
          block = math.max(block, height);
        }
        over = math.max(over, block / math.max(1, size.height * 0.45));
        if (over <= 1.002 || small < 1) break;
        small *= math.min(0.99, 1 / over);
      }
    }

    var large = widget.titleSize * unit;
    final room = math.max(
      1.0,
      size.height -
          widget.margin * 2 * unit -
          (count > 0 ? block + widget.margin * 0.5 * unit : 0),
    );
    for (var tries = 0; tries < 24 && large > 1; tries++) {
      final style = _style(base, widget.title, large, widget.leading);
      var widest = 0.0;
      for (final word in _lines.expand((line) => line)) {
        widest = math.max(widest, measure(word, style).width);
      }
      final tall =
          measure(
            _lines.map((line) => line.join(' ')).join('\n'),
            style,
            inside,
          ).height +
          (_joins(widget.title) ? 0 : large * 0.18);
      final over = math.max(widest / inside, math.sqrt(tall / room));
      if (over <= 1.002) break;
      large *= math.min(0.98, 1 / over);
    }
    painter.dispose();
    return (large, small);
  }

  @override
  Widget build(BuildContext context) {
    final columns = widget.columns.expand((column) => column).join('\n');
    final direction =
        _rightToLeft.hasMatch(widget.title.isEmpty ? columns : widget.title)
        ? TextDirection.rtl
        : TextDirection.ltr;
    return Semantics(
      label: '${widget.title}\n$columns'.trim(),
      excludeSemantics: true,
      child: Directionality(
        textDirection: direction,
        child: ClipRect(
          child: LayoutBuilder(
            builder: (context, box) {
              final size = box.biggest;
              final base = DefaultTextStyle.of(context).style.merge(
                TextStyle(
                  color: widget.ink,
                  fontFamily: widget.font,
                  fontWeight: widget.weight,
                  leadingDistribution: TextLeadingDistribution.even,
                  decoration: TextDecoration.none,
                ),
              );
              final (large, small) = _fit(base, size, direction);
              final moving = widget.wander != 0 && !_still;
              return Stack(
                fit: StackFit.expand,
                children: [
                  if (widget.picture != null) ...[
                    // A photo with no background shows the paper behind it.
                    ColoredBox(color: widget.paper),
                    widget.picture!,
                  ],
                  RepaintBoundary(
                    child: CustomPaint(
                      isComplex: true,
                      // The grain is mixed with what lies under it.
                      willChange: moving || widget.picture != null,
                      painter: _Paper(widget, _noise, moving ? _clock : null),
                    ),
                  ),
                  RepaintBoundary(
                    child: AnimatedBuilder(
                      animation: _clock,
                      builder: (context, _) => _type(
                        _still ? _settledAt : _clock.value * _total,
                        size.shortestSide / 100,
                        base,
                        large,
                        small,
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }

  static double _part(double t, double at, double length) =>
      length > 0 ? ((t - at) / length).clamp(0.0, 1.0) : (t >= at ? 1.0 : 0.0);
  static double _slowDown(double p) => 1 - math.pow(1 - p, 3).toDouble();
  static double _speedUp(double p) => math.pow(p, 3).toDouble();

  Widget _type(
    double t,
    double unit,
    TextStyle base,
    double large,
    double small,
  ) {
    final margin = widget.margin * unit;
    final leaves = _leaves && !_still;
    final every = _ms(widget.wordEvery);
    final hidden = TextStyle(color: widget.ink.withValues(alpha: 0));
    var n = 0;
    return Stack(
      children: [
        PositionedDirectional(
          start: margin,
          end: margin,
          top: margin + (_joins(widget.title) ? 0 : large * 0.18),
          child: Text.rich(
            TextSpan(
              children: [
                for (final (i, line) in _lines.indexed) ...[
                  if (i > 0) const TextSpan(text: '\n'),
                  for (final (j, word) in line.indexed)
                    TextSpan(
                      text: j > 0 ? ' $word' : word,
                      style: t >= n * every && !(leaves && t >= _wordOut(n++))
                          ? null
                          : hidden,
                    ),
                ],
              ],
            ),
            style: _style(base, widget.title, large, widget.leading),
            textScaler: TextScaler.noScaling,
          ),
        ),
        if (widget.columns.isNotEmpty)
          PositionedDirectional(
            start: margin,
            end: margin,
            bottom: margin,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final (i, column) in widget.columns.indexed) ...[
                  if (i > 0) SizedBox(width: widget.gap * unit),
                  Expanded(child: _column(t, i, column, unit, base, small)),
                ],
              ],
            ),
          ),
      ],
    );
  }

  Widget _column(
    double t,
    int i,
    List<String> column,
    double unit,
    TextStyle base,
    double em,
  ) {
    final leaves = _leaves && !_still;
    final wiped = leaves
        ? _speedUp(_part(t, _columnOut(i) + 80 * _pace, 400 * _pace))
        : 0.0;
    final drawn = _slowDown(_part(t, _columnAt(i), _ms(widget.draw)));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // It is drawn from the start of the line and wiped away from there too.
        SizedBox(
          height: widget.rule * unit,
          child: FractionallySizedBox(
            alignment: wiped > 0
                ? AlignmentDirectional.centerEnd
                : AlignmentDirectional.centerStart,
            widthFactor: wiped > 0 ? 1 - wiped : drawn,
            child: ColoredBox(color: widget.ink),
          ),
        ),
        SizedBox(height: em * 0.53),
        for (final (j, line) in column.indexed)
          _line(
            _case(line),
            math.max(
              1 -
                  _slowDown(
                    _part(
                      t,
                      _columnAt(i) + j * _ms(widget.lineEvery),
                      _ms(widget.rise),
                    ),
                  ),
              leaves
                  ? _speedUp(
                      _part(
                        t,
                        _columnOut(i) + (column.length - 1 - j) * 50 * _pace,
                        300 * _pace,
                      ),
                    )
                  : 0,
            ),
            base,
            em,
          ),
      ],
    );
  }

  /// One line behind its own edge. It is open at the sides, so it may be a
  /// little longer than its rule.
  Widget _line(String text, double down, TextStyle base, double em) => ClipRect(
    clipper: _Sides(em * 0.1),
    child: SizedBox(
      height: em * (_joins(text) ? 1.25 : 1),
      child: OverflowBox(
        maxWidth: double.infinity,
        maxHeight: double.infinity,
        minWidth: 0,
        minHeight: 0,
        alignment: AlignmentDirectional.topStart,
        child: Transform.translate(
          offset: Offset(0, down * em * (_joins(text) ? 1.4 : 1.17)),
          child: Opacity(
            opacity: down < 1 ? 1 : 0,
            child: Text(
              text,
              style: _style(base, text, em, 1),
              softWrap: false,
              textScaler: TextScaler.noScaling,
            ),
          ),
        ),
      ),
    ),
  );
}

class _Sides extends CustomClipper<Rect> {
  const _Sides(this.spare);
  final double spare;

  @override
  Rect getClip(Size size) =>
      Rect.fromLTRB(-10000, -spare, 10000, size.height + spare);

  @override
  bool shouldReclip(_Sides old) => old.spare != spare;
}

/// A square of grey noise, the same one every time, shared by every poster.
abstract final class _Grain {
  static const side = 256;
  static ui.Image? image;

  static void make(void Function(ui.Image) ready) {
    final pixels = Uint8List(side * side * 4);
    var seed = 7;
    for (var i = 0; i < pixels.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) % 0x100000000;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = seed ~/ 0x1000000;
      pixels[i + 3] = 255;
    }
    ui.decodeImageFromPixels(pixels, side, side, ui.PixelFormat.rgba8888, (
      made,
    ) {
      ready(image ??= made);
    });
  }
}

/// The background, the gradient and the grain.
class _Paper extends CustomPainter {
  _Paper(this.of, this.noise, this.clock) : super(repaint: clock);
  final GradientPoster of;
  final ui.Image? noise;
  final Animation<double>? clock;

  /// Two soft shapes, a wide one and a smaller, sharper one near its top:
  /// middle, radii, angle and blur, in percent.
  static const _shapes = [
    (-0.8, 5.6, 23.6, 29.4, 30.1, 7.2),
    (4.6, -12.2, 19.5, 15.9, -6.1, 4.6),
  ];

  /// Both are coloured by the same run of colours, between these two heights.
  static const _top = -27.1, _bottom = 44.8;

  @override
  void paint(Canvas canvas, Size size) {
    final frame = Offset.zero & size;
    final unit = size.shortestSide / 100;
    if (of.picture == null) {
      canvas.drawRect(frame, Paint()..color = of.paper);
      _gradient(canvas, size, unit);
    }
    final noise = this.noise;
    if (noise == null || of.grain <= 0 || of.grainSize <= 0) return;
    final scale = of.grainSize * unit;
    canvas.drawRect(
      frame,
      Paint()
        ..color = Color.fromRGBO(0, 0, 0, of.grain.clamp(0.0, 1.0))
        ..blendMode = BlendMode.overlay
        ..shader = ImageShader(
          noise,
          TileMode.repeated,
          TileMode.repeated,
          Matrix4.diagonal3Values(scale, scale, 1).storage,
          filterQuality: FilterQuality.medium,
        ),
    );
  }

  void _gradient(Canvas canvas, Size size, double unit) {
    if (of.colors.isEmpty) return;
    final colors = of.colors.length > 1
        ? of.colors
        : [of.colors.first, of.colors.first];
    // One slow round, back to where it started.
    final round = (clock?.value ?? 0) * 2 * math.pi;
    final s = unit * of.gradientSize / 100;
    canvas
      ..save()
      ..translate(
        size.width * (50 + of.gradientX) / 100 +
            of.wander * unit * math.sin(round),
        size.height * (50 + of.gradientY) / 100 +
            of.wander * unit * (math.cos(round) - 1),
      )
      ..rotate(of.gradientAngle * math.pi / 180);
    for (final (x, y, rx, ry, degrees, blur) in _shapes) {
      final angle = degrees * math.pi / 180;
      final sigma = blur * of.softness * s;
      final oval = Rect.fromCenter(
        center: Offset.zero,
        width: rx * 2 * s,
        height: ry * 2 * s,
      );
      // The shape is turned, its colours still run straight down.
      final straightDown = Offset(math.sin(angle), math.cos(angle)) * s;
      final paint = Paint()
        ..isAntiAlias = true
        ..shader = ui.Gradient.linear(
          straightDown * (_top - y),
          straightDown * (_bottom - y),
          colors,
          [for (var i = 0; i < colors.length; i++) i / (colors.length - 1)],
        );
      canvas
        ..save()
        ..translate(x * s, y * s)
        ..rotate(angle);
      if (sigma > 0) {
        canvas
          ..saveLayer(
            oval.inflate(sigma * 3),
            Paint()
              ..imageFilter = ui.ImageFilter.blur(
                sigmaX: sigma,
                sigmaY: sigma,
                tileMode: TileMode.decal,
              ),
          )
          ..drawOval(oval, paint)
          ..restore();
      } else {
        canvas.drawOval(oval, paint);
      }
      canvas.restore();
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_Paper old) => true;
}
