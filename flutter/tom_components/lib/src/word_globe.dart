import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

/// A ball with words around it, turning at an even pace. It is a true ball: the
/// words bend, narrow and pale as they go round the edge.
class WordGlobe extends StatefulWidget {
  const WordGlobe({
    super.key,
    required this.text,
    this.paper = const Color(0xFFE2E2E2),
    this.ball = const Color(0xFFFFFFFF),
    this.ink = const Color(0xFF111111),
    this.ballSize = 72,
    this.font,
    this.weight = FontWeight.w400,
    this.size = 23,
    this.tracking = -0.02,
    this.leading = 0.79,
    this.spacing = 160,
    this.tilt = 7.5,
    this.lean = 0,
    this.perspective = 0.14,
    this.fade = 1,
    this.shadow = 0.05,
    this.shadowSize = 1.4,
    this.grain = 0.12,
    this.turn = const Duration(milliseconds: 6000),
    this.reverse = false,
    this.from = 60,
  });

  /// The words on the ball. A new line in the text is a new line on the ball.
  final String text;

  /// Colour of the background.
  final Color paper;

  /// Colour of the ball.
  final Color ball;

  /// Colour of the words.
  final Color ink;

  /// Width of the ball, as a percentage of the shorter side.
  final double ballSize;

  /// Font family of the words. The app's own when left out.
  final String? font;
  final FontWeight weight;

  /// Size of the words, in degrees around the ball. Words that are too long are
  /// made to fit.
  final double size;

  /// Space between the letters, in ems.
  final double tracking;

  /// Distance between the lines, as a share of the size of the words.
  final double leading;

  /// From the middle of the words to the middle of the next time they appear,
  /// in degrees.
  final double spacing;

  /// How far the ball tips back, in degrees.
  final double tilt;

  /// How far the ball leans to the side, in degrees.
  final double lean;

  /// How close you stand. 0 is far away, 1 is very near.
  final double perspective;

  /// How much the words pale towards the edge, from 0 to 1.
  final double fade;

  /// How dark the soft shadow around the ball is, from 0 to 1.
  final double shadow;

  /// How far the shadow reaches, in times the size of the ball.
  final double shadowSize;

  /// How much grain the background has, from 0 to 1.
  final double grain;

  /// How long until the words are back where they began. Longer is slower.
  final Duration turn;

  /// Turn the other way.
  final bool reverse;

  /// Where the words begin, in degrees from the middle.
  final double from;

  @override
  State<WordGlobe> createState() => _WordGlobeState();
}

class _WordGlobeState extends State<WordGlobe>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  final _writer = _Writer();
  bool _still = false;
  ui.Image? _noise = _Grain.image;

  @override
  void initState() {
    super.initState();
    if (_noise == null) {
      _Grain.make((image) {
        if (mounted) setState(() => _noise = image);
      });
    }
    // A font that arrives late is drawn as soon as it is here.
    PaintingBinding.instance.systemFonts.addListener(_rewrite);
  }

  void _rewrite() => setState(_writer.forget);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(WordGlobe old) {
    super.didUpdateWidget(old);
    _play();
  }

  /// With animations turned off the ball stands still, with the words in front.
  void _play() {
    if (_still || widget.turn <= Duration.zero) {
      _clock.stop();
    } else if (_clock.duration != widget.turn || !_clock.isAnimating) {
      _clock
        ..duration = widget.turn
        ..repeat();
    }
  }

  @override
  void dispose() {
    PaintingBinding.instance.systemFonts.removeListener(_rewrite);
    _clock.dispose();
    _writer.forget();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(context).style.merge(
      TextStyle(
        color: widget.ink,
        fontFamily: widget.font,
        fontWeight: widget.weight,
        decoration: TextDecoration.none,
      ),
    );
    return Semantics(
      label: widget.text.replaceAll(RegExp(r'\s+'), ' ').trim(),
      image: true,
      child: ClipRect(
        child: Stack(
          fit: StackFit.expand,
          children: [
            RepaintBoundary(
              child: CustomPaint(painter: _Ground(widget, _noise)),
            ),
            RepaintBoundary(
              child: CustomPaint(
                painter: _Ball(
                  widget,
                  _writer,
                  style,
                  MediaQuery.maybeDevicePixelRatioOf(context) ?? 1,
                  _clock,
                  _still,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

const _rad = math.pi / 180;

/// Arabic letters join, so they are not pulled together, and the lines need
/// more air.
bool _joins(String text) => text.contains(RegExp(r'[\u0600-\u08FF]'));
final _rightToLeft = RegExp(
  r'^[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]',
);

/// The words, written flat, and how large they are on the ball, in radians.
typedef _Words = ({ui.Image picture, double width, double height});

/// Writes the words once and keeps them until something about them changes.
class _Writer {
  Object? _key;
  _Words? _words;

  void forget() {
    _words?.picture.dispose();
    _words = null;
    _key = null;
  }

  /// [side] is the width of the ball in real pixels.
  _Words? write(WordGlobe of, TextStyle style, double apart, double side) {
    final key = (
      of.text,
      style,
      of.size,
      of.tracking,
      of.leading,
      apart,
      side.round(),
    );
    if (_words != null && _key == key) return _words;
    forget();
    final lines = [for (final line in of.text.split('\n')) line.trim()];
    if (lines.every((line) => line.isEmpty)) return null;
    final joined = _joins(of.text);
    final gap = joined ? 0.0 : of.tracking;
    final step = joined ? math.max(1.2, of.leading) : of.leading;
    final direction = _rightToLeft.hasMatch(of.text)
        ? TextDirection.rtl
        : TextDirection.ltr;
    TextPainter set(String line, double em) => TextPainter(
      text: TextSpan(
        text: line,
        style: style.copyWith(
          fontSize: em,
          letterSpacing: gap * em,
          height: null,
        ),
      ),
      textDirection: direction,
      maxLines: 1,
    )..layout();

    // Everything is measured in ems first.
    var across = 0.1;
    for (final line in lines) {
      final painter = set(line, 100);
      across = math.max(across, painter.width / 100 - gap);
      painter.dispose();
    }
    final down = (lines.length - 1) * step + 1.1;
    // The words keep a little room before they come round again, and stay off
    // the poles.
    final em =
        [of.size, apart * 0.94 / across, 130 / down].reduce(math.min) * _rad;

    // Room for accents and tails, and an empty edge all around.
    final width = across + 0.6, height = down + 1.2;
    final px = math.max(
      4.0,
      [em * side * 0.62, 4096 / width, 4096 / height].reduce(math.min),
    );
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    for (final (i, line) in lines.indexed) {
      final painter = set(line, px);
      final base =
          (height / 2 +
              (i - (lines.length - 1) / 2) * step +
              (joined ? 0.3 : 0.39)) *
          px;
      painter.paint(
        canvas,
        Offset(
          // The space after the last letter is not part of the line.
          (width * px - painter.width + gap * px) / 2,
          base -
              painter.computeDistanceToActualBaseline(TextBaseline.alphabetic),
        ),
      );
      painter.dispose();
    }
    final w = (width * px).ceil(), h = (height * px).ceil();
    final drawing = recorder.endRecording();
    final picture = drawing.toImageSync(w, h);
    drawing.dispose();
    _key = key;
    return _words = (picture: picture, width: w / px * em, height: h / px * em);
  }
}

/// The ball and its words, as they stand at this moment.
class _Ball extends CustomPainter {
  _Ball(
    this.of,
    this.writer,
    this.style,
    this.pixelRatio,
    this.clock,
    this.still,
  ) : super(repaint: clock);
  final WordGlobe of;
  final _Writer writer;
  final TextStyle style;
  final double pixelRatio;
  final Animation<double> clock;
  final bool still;

  /// The words lie on a net of small tiles, fine enough to look round.
  static const _columns = 96, _rows = 32;

  @override
  void paint(Canvas canvas, Size size) {
    final middle = size.center(Offset.zero);
    final radius = size.shortestSide * of.ballSize / 200;
    if (radius <= 0) return;
    canvas.drawCircle(middle, radius, Paint()..color = of.ball);

    final apart = of.spacing.clamp(20.0, 360.0);
    final words = writer.write(of, style, apart, radius * 2 * pixelRatio);
    if (words == null) return;

    // Arabic is read from the right, so it comes round from the other side.
    final backwards = _rightToLeft.hasMatch(of.text) != of.reverse;
    final way = backwards ? 1.0 : -1.0;
    final angle = still ? 0.0 : way * (clock.value * apart - of.from);

    canvas
      ..save()
      ..clipPath(
        Path()..addOval(Rect.fromCircle(center: middle, radius: radius)),
      )
      ..translate(middle.dx, middle.dy);
    final paint = Paint()
      ..isAntiAlias = true
      ..shader = ImageShader(
        words.picture,
        TileMode.decal,
        TileMode.decal,
        Matrix4.identity().storage,
        filterQuality: FilterQuality.medium,
      );
    // Every time the words appear on the side that faces you.
    final reach = 100 + words.width / 2 / _rad;
    for (
      var n = ((-reach - angle) / apart).ceil();
      angle + n * apart <= reach;
      n++
    ) {
      final net = _net(words, (angle + n * apart) * _rad, radius);
      if (net == null) continue;
      canvas.drawVertices(net, BlendMode.modulate, paint);
      net.dispose();
    }
    canvas.restore();
  }

  ui.Vertices? _net(_Words words, double angle, double radius) {
    final far = 1 / of.perspective.clamp(0.01, 0.9);
    final zoom = math.sqrt(far * far - 1) * radius;
    final tilt = of.tilt * _rad, lean = of.lean * _rad;
    final (ct, st) = (math.cos(tilt), math.sin(tilt));
    final (cl, sl) = (math.cos(lean), math.sin(lean));
    const across = _columns + 1;
    const count = across * (_rows + 1);
    final places = Float32List(count * 2);
    final from = Float32List(count * 2);
    final shades = Int32List(count);
    final seen = List.filled(count, false);

    var i = 0;
    for (var row = 0; row <= _rows; row++) {
      final v = row / _rows;
      final up = (0.5 - v) * words.height;
      final (cu, su) = (math.cos(up), math.sin(up));
      for (var column = 0; column <= _columns; column++, i++) {
        final u = column / _columns;
        final round = angle + (u - 0.5) * words.width;
        final x = cu * math.sin(round), z = cu * math.cos(round);
        // Tip it, lean it, then look at it from [far] away.
        final y1 = su * ct + z * st, z1 = z * ct - su * st;
        final x2 = x * cl - y1 * sl, y2 = x * sl + y1 * cl;
        places[i * 2] = x2 / (far - z1) * zoom;
        places[i * 2 + 1] = -y2 / (far - z1) * zoom;
        from[i * 2] = u * words.picture.width;
        from[i * 2 + 1] = v * words.picture.height;
        seen[i] = z1 > 1 / far - 0.02;
        final pale = math.pow((z1 / 0.62).clamp(0.0, 1.0), 1.5);
        final shade = 1 + (pale - 1) * of.fade.clamp(0.0, 1.0);
        shades[i] = ((shade * 255).round() << 24) | 0xFFFFFF;
      }
    }

    final corners = <int>[];
    for (var row = 0; row < _rows; row++) {
      for (var column = 0; column < _columns; column++) {
        final a = row * across + column;
        final b = a + 1, c = a + across, d = c + 1;
        if (seen[a] && seen[b] && seen[c] && seen[d]) {
          corners.addAll([a, b, c, b, d, c]);
        }
      }
    }
    if (corners.isEmpty) return null;
    return ui.Vertices.raw(
      ui.VertexMode.triangles,
      places,
      textureCoordinates: from,
      colors: shades,
      indices: Uint16List.fromList(corners),
    );
  }

  @override
  bool shouldRepaint(_Ball old) => true;
}

/// The background, with its shadow and grain. It stands still.
class _Ground extends CustomPainter {
  _Ground(this.of, this.noise);
  final WordGlobe of;
  final ui.Image? noise;

  @override
  void paint(Canvas canvas, Size size) {
    final frame = Offset.zero & size;
    canvas.drawRect(frame, Paint()..color = of.paper);
    final reach = size.shortestSide * of.ballSize / 200 * of.shadowSize;
    if (of.shadow > 0 && of.shadowSize > 1 && reach > 0) {
      canvas.drawRect(
        frame,
        Paint()
          ..shader = ui.Gradient.radial(
            size.center(Offset.zero),
            reach,
            [
              Color.fromRGBO(0, 0, 0, of.shadow.clamp(0.0, 1.0)),
              const Color(0x00000000),
            ],
            [1 / of.shadowSize, 1],
          ),
      );
    }
    final noise = this.noise;
    if (noise == null || of.grain <= 0) return;
    final scale = size.shortestSide / 100 * 0.14;
    if (scale <= 0) return;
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

  @override
  bool shouldRepaint(_Ground old) => true;
}

/// A square of grey noise, the same one every time, shared by every ball.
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
