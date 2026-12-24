import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'tom_style.dart';

/// A finish-line poster that plays: the result fills the frame and wipes away,
/// the title lands word by word, a tracking shot flashes past and the stats are
/// typed out. Every frame is worked out from one number, the time.
class SessionComplete extends StatefulWidget {
  const SessionComplete({
    super.key,
    this.child,
    this.result = '58.42s',
    this.title = 'Session Complete.',
    this.brand = 'TOM',
    this.stats = const [
      'Distance: 400m',
      'Time: 58.42s',
      'Pace: 2:26 / km',
      'HR avg: 172 bpm',
    ],
    this.track = true,
    this.color = const Color(0xFFE8230C),
    this.onColor = const Color(0xFFF4F4F4),
    this.titleSize = 17,
    this.titleWeight = FontWeight.w700,
    this.grain = 0.25,
    this.dim = 0.28,
    this.stride = const Duration(milliseconds: 720),
    this.dark = const Duration(milliseconds: 650),
    this.wall = const Duration(milliseconds: 1050),
    this.hold = const Duration(milliseconds: 950),
    this.scan = const Duration(milliseconds: 500),
    this.rest = const Duration(milliseconds: 2950),
    this.loop = true,
  });

  /// Your own film or photo. Leave it out and a drawn runner runs.
  final Widget? child;

  /// The result that fills the frame at the start.
  final String result;

  /// Arrives one word at a time.
  final String title;

  /// Small name above the title.
  final String brand;

  /// Typed out at the bottom, each as "Label: value".
  final List<String> stats;

  /// Draw the running track in the corner.
  final bool track;

  /// The film is printed in this colour on black.
  final Color color;

  /// Colour of everything written on it.
  final Color onColor;

  /// Size of the title, as a percentage of the shorter side.
  final double titleSize;
  final FontWeight titleWeight;

  /// How strong the film grain is, from 0 to 1.
  final double grain;

  /// How much the film darkens behind the stats, from 0 to 1.
  final double dim;

  /// How long the runner takes for two steps.
  final Duration stride;

  /// How long the frame stays black first.
  final Duration dark;

  /// How long the result fills the frame.
  final Duration wall;

  /// How long the title stays in the middle.
  final Duration hold;

  /// How long the grey tracking shot lasts. Zero leaves it out.
  final Duration scan;

  /// How long it all stays at the end.
  final Duration rest;
  final bool loop;

  @override
  State<SessionComplete> createState() => _SessionCompleteState();
}

class _SessionCompleteState extends State<SessionComplete>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  bool _still = false;

  static double _ms(Duration d) => d.inMicroseconds / 1000;

  double get _dark => _ms(widget.dark);
  double get _wallAt => _dark + 80;
  double get _titleAt => _dark + _ms(widget.wall);
  double get _scanAt => _titleAt + _ms(widget.hold);
  double get _statsAt => _scanAt + _ms(widget.scan);
  double get _total => _statsAt + _ms(widget.rest);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(SessionComplete old) {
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

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: [widget.title, ...widget.stats].join(' '),
      excludeSemantics: true,
      child: ClipRect(
        child: ColoredBox(
          color: Colors.black,
          child: LayoutBuilder(
            builder: (context, box) => AnimatedBuilder(
              animation: _clock,
              child: widget.child,
              builder: (context, film) =>
                  _frame(_clock.value * _total, box.biggest, film),
            ),
          ),
        ),
      ),
    );
  }

  static double _easeOut(double p) =>
      1 - math.pow(1 - p.clamp(0.0, 1.0), 4).toDouble();
  static double _easeInOut(double p) =>
      Curves.easeInOutQuart.transform(p.clamp(0.0, 1.0));

  Widget _frame(double t, Size size, Widget? film) {
    final lit = t >= _dark;
    final scan = _ms(widget.scan);
    final scanning = t >= _scanAt && t < _statsAt;
    final unit = size.shortestSide / 100;
    final stride = _ms(widget.stride);
    final words = widget.title.split(RegExp(r'\s+'))
      ..removeWhere((w) => w.isEmpty);
    final pace = math.min(
      250.0,
      _ms(widget.hold) * 0.6 / math.max(1, words.length),
    );
    // The title waits in the middle, then climbs to the top.
    final climb = _easeInOut((t - _scanAt + 100) / 600);
    final dim = scanning
        ? 0.0
        : widget.dim * ((t - _statsAt) / 100).clamp(0.0, 1.0);

    // Your film stays in the tree while the frame is black, so it keeps playing.
    return Visibility.maintain(
      visible: lit,
      child: Stack(
        fit: StackFit.expand,
        children: [
          ColorFiltered(
            colorFilter: _print(widget.color, scanning),
            child:
                film ??
                CustomPaint(
                  painter: _RunnerPainter(time: t, stride: stride),
                ),
          ),
          ColoredBox(color: Colors.black.withValues(alpha: dim)),
          if (widget.grain > 0)
            Opacity(
              opacity: widget.grain.clamp(0.0, 1.0),
              child: Transform.translate(
                offset: Offset(
                  -((t ~/ 80) * 97 % 100).toDouble(),
                  -((t ~/ 80) * 61 % 100).toDouble(),
                ),
                child: const RepaintBoundary(
                  child: CustomPaint(painter: _GrainPainter()),
                ),
              ),
            ),
          if (scanning)
            CustomPaint(
              painter: _MarksPainter(
                points: _Runner(t, stride).points,
                shown: ((t - _scanAt) / (scan * 0.7)).clamp(0.0, 1.0),
              ),
            ),
          if (t >= _wallAt && t < _titleAt) _wall(t, size),
          if (widget.brand.isNotEmpty && t >= _titleAt + pace * words.length)
            Positioned(
              top: size.height * 0.062,
              left: 0,
              right: 0,
              child: Text(
                widget.brand,
                textAlign: TextAlign.center,
                style: _type(unit * 3.6, FontWeight.w600, -0.03, 1),
              ),
            ),
          Positioned(
            top: size.height * (0.5 - climb * 0.39),
            left: unit * 4,
            right: unit * 4,
            child: FractionalTranslation(
              translation: Offset(0, (climb - 1) * 0.5),
              child: _title(t, words, pace, unit * widget.titleSize),
            ),
          ),
          Positioned(
            left: unit * 10,
            right: unit * 10,
            bottom: unit * 8,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(child: _stats(t, unit * 3)),
                if (widget.track)
                  CustomPaint(
                    size: Size(unit * 23, unit * 23 * 50 / 84),
                    painter: _TrackPainter(
                      ring: _easeOut((t - _scanAt - scan * 0.4) / 500),
                      stretch: 34 * _easeInOut((t - _statsAt + 100) / 600),
                      color: widget.onColor,
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  TextStyle _type(double size, FontWeight weight, double spacing, double line) {
    return TextStyle(
      fontSize: size,
      fontWeight: weight,
      letterSpacing: size * spacing,
      height: line,
      color: widget.onColor,
      decoration: TextDecoration.none,
    );
  }

  static const int _rows = 12;

  /// The result over and over, in two blocks. Each fills from the top and wipes
  /// away from the bottom, right to left.
  Widget _wall(double t, Size size) {
    const half = _rows ~/ 2;
    final fontSize = math.min(size.width * 0.106, size.height * 0.084);
    final style = _type(fontSize, FontWeight.w700, -0.05, 1);
    return OverflowBox(
      maxWidth: double.infinity,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var row = 0; row < _rows; row++)
            Container(
              height: size.height * 0.072,
              margin: EdgeInsets.only(
                top: row == half ? size.height * 0.046 : 0,
              ),
              child: Opacity(
                opacity: t < _wallAt + row * 14 ? 0 : 1,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (var i = 0; i < 7; i++)
                      Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: fontSize * 0.375,
                        ),
                        child: ClipRect(
                          clipper: _Wipe(
                            (((t - _wallAt) / (_titleAt - _wallAt) -
                                        0.28 -
                                        (half - 1 - row % half) * 0.065) /
                                    0.38)
                                .clamp(0.0, 1.0),
                          ),
                          child: Text(widget.result, maxLines: 1, style: style),
                        ),
                      ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _title(double t, List<String> words, double pace, double size) {
    final style = _type(size, widget.titleWeight, -0.05, 0.9);
    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: size * 5.4),
        child: Wrap(
          alignment: WrapAlignment.center,
          spacing: size * 0.22,
          children: [
            for (final (i, word) in words.indexed)
              Opacity(
                opacity: t < _titleAt + i * pace ? 0 : 1,
                child: Transform.translate(
                  offset: Offset(
                    0,
                    (1 - _easeOut((t - _titleAt - i * pace) / 350)) *
                        0.18 *
                        size,
                  ),
                  child: Text(word, style: style),
                ),
              ),
          ],
        ),
      ),
    );
  }

  /// Typed as one long line, so each row waits for the one above it.
  Widget _stats(double t, double size) {
    final style = _type(size, FontWeight.w400, 0, 1.35).copyWith(
      fontFamily: 'monospace',
      fontFamilyFallback: const ['Menlo', 'Roboto Mono', 'Courier'],
    );
    var left = ((t - _statsAt) / 22).floor();
    Widget type(String text) {
      final n = left.clamp(0, text.length);
      left -= text.length;
      return Text.rich(
        TextSpan(
          text: Tom.caps(text.substring(0, n)),
          children: [
            TextSpan(
              text: Tom.caps(text.substring(n)),
              style: const TextStyle(color: Color(0x00000000)),
            ),
          ],
        ),
        style: style,
      );
    }

    return Table(
      columnWidths: const {0: IntrinsicColumnWidth(), 1: FlexColumnWidth()},
      children: [
        for (final line in widget.stats)
          TableRow(
            children: [
              Padding(
                padding: EdgeInsets.only(right: size * 0.9),
                child: type(line.substring(0, line.indexOf(':') + 1)),
              ),
              type(line.substring(line.indexOf(':') + 1).trim()),
            ],
          ),
      ],
    );
  }
}

/// Black and white, printed on [color]. The tracking shot is its grey negative.
ColorFilter _print(Color color, bool scanning) {
  const r = 0.2126, g = 0.7152, b = 0.0722;
  List<double> row(double ink) {
    final k = scanning ? -0.5 : ink;
    return [r * k, g * k, b * k, 0, scanning ? 168 : 0];
  }

  return ColorFilter.matrix([
    ...row(color.r),
    ...row(color.g),
    ...row(color.b),
    0, 0, 0, 1, 0, //
  ]);
}

/// Keeps the left part and cuts the rest away.
class _Wipe extends CustomClipper<Rect> {
  const _Wipe(this.gone);

  /// How much is cut away, from 0 to 1.
  final double gone;

  @override
  Rect getClip(Size size) =>
      Rect.fromLTRB(0, -size.height, size.width * (1 - gone), size.height * 2);

  @override
  bool shouldReclip(_Wipe old) => old.gone != gone;
}

/// Everything about the film is drawn in a frame of 720 by 900 that covers the box.
void _cover(Canvas canvas, Size size) {
  final scale = math.max(size.width / 720, size.height / 900);
  canvas
    ..clipRect(Offset.zero & size)
    ..translate(size.width / 2, size.height / 2)
    ..scale(scale)
    ..translate(-360, -450);
}

/// A point [length] away. The angle starts straight down and grows towards the front.
Offset _reach(Offset from, double length, double angle) =>
    from + Offset(length * math.sin(angle), length * math.cos(angle));

/// A limb: thick at one end, thin at the other, round at both.
Path _limb(Offset a, double ra, Offset b, double rb) {
  final n = Offset(a.dy - b.dy, b.dx - a.dx) / math.max(1, (b - a).distance);
  Offset at(Offset p, double r) => p + n * r;
  return Path()
    ..moveTo(at(a, ra).dx, at(a, ra).dy)
    ..lineTo(at(b, rb).dx, at(b, rb).dy)
    ..arcToPoint(at(b, -rb), radius: Radius.circular(rb), clockwise: false)
    ..lineTo(at(a, -ra).dx, at(a, -ra).dy)
    ..arcToPoint(at(a, ra), radius: Radius.circular(ra), clockwise: false)
    ..close();
}

/// A runner seen from the side, drawn from nothing but the time.
class _Runner {
  _Runner(double time, double stride) {
    final phase = time / stride * math.pi * 2;
    final bob = 14 * math.cos(phase * 2);
    final hip = Offset(318, 590 + bob);
    final shoulder = Offset(402, 292 + bob);
    final neck = Offset(440, 226 + bob);
    final waist = Offset(350, 480 + bob);
    final nearPoints = _side(near, phase, hip, shoulder);
    final farPoints = _side(
      far,
      phase + math.pi,
      hip,
      shoulder + const Offset(22, 0),
    );
    body
      ..addPath(_limb(shoulder, 92, waist, 78), Offset.zero)
      ..addPath(_limb(waist, 78, hip, 88), Offset.zero)
      ..addPath(_limb(Offset(408, 270 + bob), 62, neck, 40), Offset.zero)
      ..addPath(_limb(neck, 40, Offset(448, 180 + bob), 38), Offset.zero);
    head = _head.shift(Offset(462, 138 + bob * 0.8));
    points = [shoulder, ...nearPoints, hip, ...farPoints];
  }

  final Path near = Path();
  final Path far = Path();
  final Path body = Path();
  late final Path head;

  /// The joints, for the tracking marks.
  late final List<Offset> points;

  /// One side of the body. [phase] is how far through a stride it is, in radians.
  static List<Offset> _side(
    Path path,
    double phase,
    Offset hip,
    Offset shoulder,
  ) {
    final thigh = 0.28 + 0.82 * math.sin(phase);
    final bend = 1 + math.cos(phase - 0.3);
    final knee = _reach(hip, 262, thigh);
    final ankle = _reach(knee, 265, thigh - 0.25 - 0.8 * bend);
    final toe = _reach(ankle, 75, thigh + 0.7 - 0.6 * bend);
    final arm = -0.3 - 0.85 * math.sin(phase);
    final fore = arm + 1.55 - 0.3 * math.sin(phase);
    final elbow = _reach(shoulder, 178, arm);
    final wrist = _reach(elbow, 150, fore);
    final hand = _reach(wrist, 34, fore + 0.25);
    for (final part in [
      _limb(hip, 84, knee, 50),
      _limb(knee, 50, ankle, 24),
      _limb(ankle, 24, toe, 14),
      _limb(shoulder, 50, elbow, 33),
      _limb(elbow, 33, wrist, 20),
      _limb(wrist, 21, hand, 17),
    ]) {
      path.addPath(part, Offset.zero);
    }
    return [elbow, wrist, knee, ankle];
  }

  static final Path _head = Path()
    ..moveTo(-58, -22)
    ..cubicTo(-62, -88, -14, -112, 30, -100)
    ..cubicTo(58, -92, 70, -66, 67, -42)
    ..cubicTo(68, -32, 84, -14, 84, -7)
    ..cubicTo(83, 0, 72, 0, 70, 4)
    ..cubicTo(73, 10, 78, 14, 74, 20)
    ..cubicTo(71, 24, 75, 28, 71, 34)
    ..cubicTo(66, 46, 58, 54, 44, 52)
    ..cubicTo(30, 50, 18, 50, 12, 62)
    ..lineTo(-46, 70)
    ..cubicTo(-40, 36, -54, 12, -58, -22)
    ..close();
}

class _RunnerPainter extends CustomPainter {
  const _RunnerPainter({required this.time, required this.stride});

  final double time;
  final double stride;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawColor(Colors.white, BlendMode.src);
    _cover(canvas, size);
    Paint ink(double opacity, double blur) => Paint()
      ..color = Colors.black.withValues(alpha: opacity)
      ..maskFilter = MaskFilter.blur(BlurStyle.normal, blur);
    // Where the limbs have just been.
    for (final (i, ago) in const [75, 50, 25].indexed) {
      final past = _Runner(time - ago, stride);
      canvas
        ..drawPath(past.near, ink(0.18 + i * 0.1, 17))
        ..drawPath(past.far, ink(0.18 + i * 0.1, 17));
    }
    final now = _Runner(time, stride);
    canvas
      ..drawPath(now.far, ink(0.8, 5))
      ..drawPath(now.near, ink(1, 5))
      ..drawPath(now.body, ink(1, 5))
      ..drawPath(now.head, ink(1, 5));
  }

  @override
  bool shouldRepaint(_RunnerPainter old) =>
      old.time != time || old.stride != stride;
}

/// Fine light specks. It is drawn once, a little too large, and only moved.
class _GrainPainter extends CustomPainter {
  const _GrainPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final random = math.Random(7);
    final count = math.min(40000, size.width * size.height ~/ 14);
    canvas.drawPoints(
      ui.PointMode.points,
      [
        for (var i = 0; i < count; i++)
          Offset(
            random.nextDouble() * (size.width + 100),
            random.nextDouble() * (size.height + 100),
          ),
      ],
      Paint()
        ..color = const Color(0x55FFFFFF)
        ..strokeWidth = 1,
    );
  }

  @override
  bool shouldRepaint(_GrainPainter old) => false;
}

/// A box, a dot and a reading on each joint, joined by a dashed line.
class _MarksPainter extends CustomPainter {
  const _MarksPainter({required this.points, required this.shown});

  final List<Offset> points;
  final double shown;

  @override
  void paint(Canvas canvas, Size size) {
    _cover(canvas, size);
    final seen = points.sublist(0, (points.length * shown).ceil());
    Paint line(double opacity) => Paint()
      ..style = PaintingStyle.stroke
      ..color = Colors.white.withValues(alpha: opacity);
    for (final (i, p) in seen.indexed) {
      if (i > 0) {
        final way = p - seen[i - 1];
        for (var d = 0.0; d < way.distance; d += 13) {
          canvas.drawLine(
            seen[i - 1] + way * (d / way.distance),
            seen[i - 1] + way * math.min(1, (d + 7) / way.distance),
            line(0.45),
          );
        }
      }
      final box = Rect.fromCenter(
        center: p,
        width: 16 + i * 37 % 46,
        height: 14 + i * 53 % 60,
      );
      canvas
        ..drawRect(box, line(0.5))
        ..drawCircle(p, 3, Paint()..color = Colors.white);
      final text = TextPainter(
        text: TextSpan(
          text: 'x: ${p.dx.round()} y: ${p.dy.round()}',
          style: const TextStyle(
            fontSize: 13,
            fontFamily: 'monospace',
            fontFamilyFallback: ['Menlo', 'Roboto Mono', 'Courier'],
            color: Colors.white,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      text.paint(canvas, box.topLeft - Offset(0, text.height + 3));
      text.dispose();
    }
  }

  @override
  bool shouldRepaint(_MarksPainter old) => true;
}

/// Rings that stretch into a running track.
class _TrackPainter extends CustomPainter {
  const _TrackPainter({
    required this.ring,
    required this.stretch,
    required this.color,
  });

  /// How far the rings have opened, from 0 to 1.
  final double ring;
  final double stretch;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 84);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.9
      ..color = color;
    for (var i = 0; i < 8; i++) {
      final r =
          (24 - i * 1.7) *
          _SessionCompleteState._easeOut(ring * 1.6 - i * 0.08);
      if (r <= 0.5) continue;
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: const Offset(42, 25),
            width: stretch + r * 2,
            height: r * 2,
          ),
          Radius.circular(r),
        ),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_TrackPainter old) =>
      old.ring != ring || old.stretch != stretch || old.color != color;
}
