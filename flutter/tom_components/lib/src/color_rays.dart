import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

/// Rays of colour that stream out from behind a title, breathing slowly, with
/// the grain of an old print. The last frame meets the first.
class ColorRays extends StatefulWidget {
  const ColorRays({
    super.key,
    this.title = '',
    this.small = const {'to', 'of', 'the', 'and', 'in', 'for', 'a', '&'},
    this.note = '',
    this.child,
    this.colors = _colors,
    this.calm = 0.17,
    this.seed = 8,
    this.rays = 4,
    this.bands = 0.55,
    this.wave = 0.38,
    this.bend = 0.5,
    this.angle = 0,
    this.x = 50,
    this.y = 50,
    this.spray = 0.08,
    this.grain = 0.14,
    this.grainSize = 0.2,
    this.grainRate = 10,
    this.duration = const Duration(milliseconds: 8000),
    this.flow = 0,
    this.turns = 0,
    this.ink = const Color(0xFF1B1718),
    this.font,
    this.weight = FontWeight.w900,
    this.stretch = 1.2,
    this.uppercase = true,
    this.titleSize = 51,
    this.noteSize = 5.9,
    this.noteWeight = FontWeight.w500,
    this.tracking = -0.03,
    this.gap = 0.1,
  });

  static const _colors = [
    Color(0xFFFDEEDD),
    Color(0xFFFA6496),
    Color(0xFFFC5C82),
    Color(0xFFFFA05F),
    Color(0xFFFCD650),
    Color(0xFFB0F06E),
    Color(0xFFECF4D6),
  ];

  /// The words in the middle. A new line in the text is a new line of the
  /// block, and every line is made equally wide.
  final String title;

  /// Words that are set at half size beside the others.
  final Set<String> small;

  /// A line under the title.
  final String note;

  /// Your own mark in place of the words.
  final Widget? child;

  /// The run of colours, from one ray to the next. The first is the calm one,
  /// and the last goes over into it.
  final List<Color> colors;

  /// How much of the run the first colour holds, from 0 to 0.9.
  final double calm;

  /// Another number is another pattern.
  final int seed;

  /// How finely the picture is divided around the middle.
  final int rays;

  /// How many colours lie side by side.
  final double bands;

  /// How much the rays swell and wave on their way out. 0 is dead straight.
  final double wave;

  /// How much the rays crowd together on one side.
  final double bend;

  /// Turns the picture, in degrees.
  final double angle;

  /// Where the rays come from, across, as a percentage of the frame.
  final double x;

  /// Where the rays come from, down, as a percentage of the frame.
  final double y;

  /// How far the grain scatters the edges of the colours, from 0 to 1.
  final double spray;

  /// How much grain lies over the colours, from 0 to 1.
  final double grain;

  /// Size of a grain, as a percentage of the shorter side.
  final double grainSize;

  /// How often the grain changes, in times a second. 0 holds it still.
  final double grainRate;

  /// Length of the loop. Longer is slower.
  final Duration duration;

  /// How many times the colours run through in one loop. Negative goes the
  /// other way.
  final int flow;

  /// How many times the picture turns round in one loop.
  final int turns;

  /// Colour of the words.
  final Color ink;

  /// Font family of the words. The app's own when left out.
  final String? font;
  final FontWeight weight;

  /// How wide the letters of the title are drawn. 1 is as designed.
  final double stretch;
  final bool uppercase;

  /// Width of the title, as a percentage of the shorter side. Words that are
  /// too long are made to fit.
  final double titleSize;

  /// Size of the note, as a percentage of the shorter side.
  final double noteSize;
  final FontWeight noteWeight;

  /// Space between the letters of the title, in ems.
  final double tracking;

  /// Space between the lines, as a share of the height of the capitals.
  final double gap;

  @override
  State<ColorRays> createState() => _ColorRaysState();
}

class _ColorRaysState extends State<ColorRays>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  bool _still = false;
  ui.Image? _run;

  @override
  void initState() {
    super.initState();
    if (_Grain.ready == null) {
      _Grain.make(() {
        if (mounted) setState(() {});
      });
    }
    _run = _drawRun();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(ColorRays old) {
    super.didUpdateWidget(old);
    if (old.colors != widget.colors || old.calm != widget.calm) {
      _run?.dispose();
      _run = _drawRun();
    }
    _play();
  }

  /// With animations turned off the picture stands still.
  void _play() {
    if (_still || widget.duration <= Duration.zero) {
      _clock.stop();
    } else if (_clock.duration != widget.duration || !_clock.isAnimating) {
      _clock
        ..duration = widget.duration
        ..repeat();
    }
  }

  /// The colours as one line that begins again where it ends.
  ui.Image _drawRun() {
    final all = widget.colors.isEmpty ? ColorRays._colors : widget.colors;
    final held = widget.calm.clamp(0.0, 0.9);
    final recorder = ui.PictureRecorder();
    Canvas(recorder).drawRect(
      const Rect.fromLTWH(0, 0, _runLength, 4),
      Paint()
        ..shader = ui.Gradient.linear(
          Offset.zero,
          const Offset(_runLength, 0),
          [all.first, ...all, all.first],
          [
            0,
            for (var i = 0; i < all.length; i++)
              held + (1 - held) * i / all.length,
            1,
          ],
        ),
    );
    final drawing = recorder.endRecording();
    final image = drawing.toImageSync(_runLength.toInt(), 4);
    drawing.dispose();
    return image;
  }

  @override
  void dispose() {
    _clock.dispose();
    _run?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(context).style.merge(
      TextStyle(
        color: widget.ink,
        fontFamily: widget.font,
        decoration: TextDecoration.none,
      ),
    );
    final child = widget.child;
    final label = '${widget.title} ${widget.note}'
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
    return ClipRect(
      child: Stack(
        fit: StackFit.expand,
        children: [
          RepaintBoundary(
            child: CustomPaint(painter: _Rays(widget, _run!, _clock)),
          ),
          if (child != null)
            Center(child: child)
          else if (label.isNotEmpty)
            Semantics(
              label: label,
              image: true,
              child: RepaintBoundary(
                child: CustomPaint(painter: _Words(widget, style)),
              ),
            ),
        ],
      ),
    );
  }
}

const _turn = math.pi * 2;
const _runLength = 1024.0;

/// The same row of numbers for the same seed, every time.
double Function() _dice(int seed) {
  var n = seed % 0x100000000;
  return () => (n = (n * 1664525 + 1013904223) % 0x100000000) / 0x100000000;
}

/// How often each wave goes round the middle, for four rays.
const _round = [0, 1, 2, 3, 1, 2, 0, 3, 1, 2, 4, 1];

typedef _Wave = ({int round, double out, int back, double from, double height});

/// The picture is a sum of waves around the middle. Each goes round a whole
/// number of times and comes back a whole number of times in the loop, so there
/// is no seam anywhere.
(List<_Wave>, double, double) _makeWaves(int seed, int rays) {
  final roll = _dice(seed * 7919 + 7);
  for (var i = 0; i < 3; i++) {
    roll();
  }
  final waves = <_Wave>[];
  var all = 0.0;
  for (final (i, times) in _round.indexed) {
    final side = roll() < 0.5 ? -1 : 1;
    final out = (roll() * 2 - 1) * 2;
    final int back;
    if (i < 6) {
      back = i.isOdd ? -1 : 1;
    } else {
      back = (roll() * 5).floor() - 2;
    }
    final from = roll() * _turn;
    final round = times == 0
        ? 0
        : side * math.max<int>(1, (times * rays / 4 + 0.5).floor());
    final height = 1 / (1 + 0.3 * times + 0.3 * back.abs());
    all += height * height;
    waves.add((round: round, out: out, back: back, from: from, height: height));
  }
  final share = 1 / math.sqrt(all / 2);
  return (
    [
      for (final w in waves)
        (
          round: w.round,
          out: w.out,
          back: w.back,
          from: w.from,
          height: w.height * share,
        ),
    ],
    roll() * _turn,
    roll() * _turn,
  );
}

/// The colours, on a net that is fine near the middle and wide at the edges.
/// Every knot knows how high the waves stand there, and the height picks the
/// colour for each pixel in between.
class _Rays extends CustomPainter {
  _Rays(this.of, this.run, this.clock) : super(repaint: clock);
  final ColorRays of;
  final ui.Image run;
  final Animation<double> clock;

  static const _rings = 44;

  @override
  void paint(Canvas canvas, Size size) {
    final frame = Offset.zero & size;
    if (size.isEmpty) return;
    final short = size.shortestSide;
    final part = clock.value;
    canvas
      ..save()
      ..clipRect(frame);

    final net = _net(size, part);
    Paint colored(double shift) => Paint()
      ..shader = ImageShader(
        run,
        TileMode.repeated,
        TileMode.clamp,
        Matrix4.translationValues(shift * _runLength, 0, 0).storage,
        filterQuality: FilterQuality.medium,
      );

    final noise = _Grain.ready;
    final step = (part * of.duration.inMicroseconds / 1e6 * of.grainRate)
        .floor();
    final cell = math.max(0.25, short * of.grainSize / 100);
    final tile = cell * _Grain.side;
    Paint grain(ui.Image image, double zoom, double from) =>
        Paint()
          ..shader = ImageShader(
            image,
            TileMode.repeated,
            TileMode.repeated,
            (Matrix4.translationValues(
              -((step * 0.618034 + from) % 1) * tile * zoom,
              -((step * 0.414214 + from) % 1) * tile * zoom,
              0,
            )..scaleByDouble(cell * zoom, cell * zoom, 1, 1)).storage,
            filterQuality: FilterQuality.low,
          );

    // The edges are scattered by laying a second picture, a little further
    // along the run of colours, through the grain.
    final spray = noise == null ? 0.0 : of.spray * 0.29;
    canvas.drawVertices(net, BlendMode.srcOver, colored(spray));
    if (noise != null && spray > 0) {
      canvas
        ..saveLayer(frame, Paint())
        ..drawVertices(net, BlendMode.srcOver, colored(-spray))
        ..drawRect(frame, grain(noise.mask, 1, 0)..blendMode = BlendMode.dstIn)
        ..restore();
    }
    net.dispose();

    final amount = of.grain.clamp(0.0, 1.0);
    if (noise != null && amount > 0) {
      canvas
        ..drawRect(
          frame,
          grain(noise.grey, 1.2, 0.37)
            ..blendMode = BlendMode.overlay
            ..color = Color.fromRGBO(0, 0, 0, amount),
        )
        ..drawRect(
          frame,
          grain(noise.specks, 1, 0)..color = Color.fromRGBO(0, 0, 0, amount),
        );
    }
    canvas.restore();
  }

  ui.Vertices _net(Size size, double part) {
    final short = size.shortestSide;
    final middle = Offset(size.width * of.x / 100, size.height * of.y / 100);
    var reach = 0.0;
    for (final corner in [
      Offset.zero,
      Offset(size.width, 0),
      Offset(0, size.height),
      Offset(size.width, size.height),
    ]) {
      reach = math.max(reach, (corner - middle).distance);
    }
    // The net has straight sides, so it goes a little past the corners.
    reach = reach / short * 1.02;

    final rays = of.rays.clamp(1, 32);
    final (waves, bendA, bendB) = _makeWaves(of.seed, rays);
    final turned = (of.angle / 360 + of.turns * part) * _turn;
    final base = 0.5 - of.flow * part;
    final columns = math.max(240, rays * 30);
    final across = columns + 1;
    final count = across * (_rings + 1);
    final places = Float32List(count * 2);
    final heights = Float32List(count * 2);

    const near = 0.004;
    for (var ring = 0; ring <= _rings; ring++) {
      final r = ring == 0
          ? 0.0
          : near * math.pow(reach / near, (ring - 1) / (_rings - 1));
      final far = r * r;
      final out = 0.5 * math.log(far + 0.01);
      final hold = (far + 0.01) / (far + 0.022);
      final from = [
        for (final w in waves)
          w.out * of.wave * out + w.from + w.back * part * _turn,
      ];
      final height = [
        for (final w in waves) w.height * of.bands * (w.round == 0 ? 1 : hold),
      ];
      for (var column = 0; column <= columns; column++) {
        final i = (ring * across + column) * 2;
        final around = column / columns * _turn;
        places[i] = middle.dx + math.sin(around) * r * short;
        places[i + 1] = middle.dy - math.cos(around) * r * short;
        var a = around - turned;
        a +=
            of.bend * math.sin(a + bendA + part * _turn) +
            of.bend * 0.5 * math.sin(2 * a + bendB - part * _turn);
        var v = base;
        for (var k = 0; k < waves.length; k++) {
          v += height[k] * math.cos(waves[k].round * a + from[k]);
        }
        heights[i] = v * _runLength;
        heights[i + 1] = 2;
      }
    }

    final corners = Uint16List(_rings * columns * 6);
    var n = 0;
    for (var ring = 0; ring < _rings; ring++) {
      for (var column = 0; column < columns; column++) {
        final a = ring * across + column;
        final b = a + 1, c = a + across, d = c + 1;
        corners[n++] = a;
        corners[n++] = b;
        corners[n++] = c;
        corners[n++] = b;
        corners[n++] = d;
        corners[n++] = c;
      }
    }
    return ui.Vertices.raw(
      ui.VertexMode.triangles,
      places,
      textureCoordinates: heights,
      indices: corners,
    );
  }

  @override
  bool shouldRepaint(_Rays old) => true;
}

/// Arabic letters join, so they are not pulled together, and the lines need
/// more air.
bool _joins(String text) => text.contains(RegExp(r'[\u0600-\u08FF]'));
final _rightToLeft = RegExp(
  r'^[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]',
);
TextDirection _direction(String text) =>
    _rightToLeft.hasMatch(text) ? TextDirection.rtl : TextDirection.ltr;

typedef _Part = ({String text, double scale, double wide});
typedef _Line = ({
  List<_Part> parts,
  double wide,
  double tracking,
  double up,
  double down,
  TextDirection direction,
});

/// The title is a block: every line as wide as the others, the capitals close
/// together. It stands still.
class _Words extends CustomPainter {
  _Words(this.of, this.style);
  final ColorRays of;
  final TextStyle style;

  /// Between a large word and a small one, for letters of 100 pixels.
  static const _between = 4;

  /// Height of the capitals, as a share of the size of the letters.
  static const _capital = 0.71;

  TextPainter _set(
    String text,
    FontWeight weight,
    double px,
    double tracking,
    TextDirection direction,
  ) => TextPainter(
    text: TextSpan(
      text: text,
      style: style.copyWith(
        fontSize: px,
        fontWeight: weight,
        letterSpacing: tracking * px,
        height: null,
      ),
    ),
    textDirection: direction,
    maxLines: 1,
  )..layout();

  void _write(Canvas canvas, TextPainter words, double x, double y) {
    words
      ..paint(
        canvas,
        Offset(
          x,
          y - words.computeDistanceToActualBaseline(TextBaseline.alphabetic),
        ),
      )
      ..dispose();
  }

  _Line _measure(List<String> words) {
    final small = {for (final word in of.small) word.toLowerCase()};
    final mixed = words.any((word) => !small.contains(word.toLowerCase()));
    final text = words.join(' ');
    final joined = _joins(text);
    final tracking = joined ? 0.0 : of.tracking;
    final direction = _direction(text);

    // Neighbours of the same size are written in one go.
    final runs = <({String text, double scale})>[];
    for (final word in words) {
      final scale = mixed && small.contains(word.toLowerCase()) ? 0.5 : 1.0;
      if (runs.isNotEmpty && runs.last.scale == scale) {
        final last = runs.removeLast();
        runs.add((text: '${last.text} $word', scale: scale));
      } else {
        runs.add((text: word, scale: scale));
      }
    }
    var wide = (runs.length - 1) * _between * of.stretch;
    final parts = <_Part>[];
    for (final run in runs) {
      final painter = _set(run.text, of.weight, 100, tracking, direction);
      final w = (painter.width - tracking * 100) * run.scale * of.stretch;
      painter.dispose();
      wide += w;
      parts.add((text: run.text, scale: run.scale, wide: w));
    }
    return (
      parts: parts,
      wide: math.max(1, wide),
      tracking: tracking,
      up: joined ? 0.95 : _capital,
      down: joined ? 0.35 : 0,
      direction: direction,
    );
  }

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || of.stretch <= 0) return;
    final short = size.shortestSide;
    final title = of.uppercase ? of.title.toUpperCase() : of.title;
    final lines = [
      for (final line in title.split('\n'))
        if (line.trim().isNotEmpty) _measure(line.trim().split(RegExp(r'\s+'))),
    ];

    var em = <double>[];
    var block = 0.0;
    if (lines.isNotEmpty) {
      final across = math.min(of.titleSize / 100 * short, size.width * 0.92);
      em = [for (final line in lines) across / line.wide];
      // A very short line does not tower over the others.
      final least = em.reduce(math.min);
      em = [for (final n in em) math.min(n, least * 2.5) * 100];
      double tall() {
        var sum = 0.0;
        for (final (i, line) in lines.indexed) {
          sum += em[i] * (line.up + line.down);
          if (i > 0) sum += of.gap * _capital * em[i];
        }
        return sum;
      }

      final room = size.height * (of.note.isEmpty ? 0.86 : 0.66);
      final fit = math.min(1.0, room / math.max(0.01, tall()));
      em = [for (final n in em) n * fit];
      block = tall();
    }

    var y = (size.height - block) / 2;
    for (final (i, line) in lines.indexed) {
      final px = em[i];
      if (i > 0) y += of.gap * _capital * px;
      y += px * line.up;
      var x = (size.width - line.wide * px / 100) / 2;
      final backwards = line.direction == TextDirection.rtl;
      for (final part in backwards ? line.parts.reversed : line.parts) {
        canvas
          ..save()
          ..translate(x, y)
          ..scale(of.stretch, 1);
        final words = _set(
          part.text,
          of.weight,
          px * part.scale,
          line.tracking,
          line.direction,
        );
        _write(canvas, words, 0, 0);
        canvas.restore();
        x += (part.wide + _between * of.stretch) * px / 100;
      }
      y += px * line.down;
    }

    if (of.note.trim().isEmpty || of.noteSize <= 0) return;
    final direction = _direction(of.note);
    final measured = _set(of.note, of.noteWeight, 100, 0, direction);
    final px = math.min(
      of.noteSize / 100 * short,
      size.width * 0.92 / math.max(1, measured.width) * 100,
    );
    measured.dispose();
    final note = _set(of.note, of.noteWeight, px, 0, direction);
    _write(
      canvas,
      note,
      (size.width - note.width) / 2,
      lines.isEmpty
          ? (size.height + px * _capital) / 2
          : y + px * 0.55 + px * _capital,
    );
  }

  @override
  bool shouldRepaint(_Words old) => old.of != of || old.style != style;
}

typedef _Tiles = ({ui.Image grey, ui.Image mask, ui.Image specks});

/// Squares of noise, the same ones every time, shared by every picture: grey,
/// see-through, and a few dark specks.
abstract final class _Grain {
  static const side = 256;
  static _Tiles? ready;

  static Future<void> make(VoidCallback done) async {
    final roll = _dice(7);
    final grey = Uint8List(side * side * 4);
    final mask = Uint8List(side * side * 4);
    final specks = Uint8List(side * side * 4);
    final values = [for (var i = 0; i < side * side; i++) roll()];
    for (var i = 0; i < values.length; i++) {
      final n = values[i];
      final at = i * 4;
      grey[at] = grey[at + 1] = grey[at + 2] = (n * 256).floor();
      grey[at + 3] = 255;
      final through = (((n - 0.5) * 4 + 0.5).clamp(0.0, 1.0) * 255).round();
      mask[at] = mask[at + 1] = mask[at + 2] = mask[at + 3] = through;
      final dark = n * values[(i * 7 + 31) % values.length] + 0.06;
      specks[at + 3] = (((dark - 0.97) / 0.03).clamp(0.0, 1.0) * 255).round();
    }
    final made = await Future.wait([
      _image(grey),
      _image(mask),
      _image(specks),
    ]);
    ready ??= (grey: made[0], mask: made[1], specks: made[2]);
    done();
  }

  static Future<ui.Image> _image(Uint8List pixels) async {
    final buffer = await ui.ImmutableBuffer.fromUint8List(pixels);
    final about = ui.ImageDescriptor.raw(
      buffer,
      width: side,
      height: side,
      pixelFormat: ui.PixelFormat.rgba8888,
    );
    final codec = await about.instantiateCodec();
    final image = (await codec.getNextFrame()).image;
    codec.dispose();
    about.dispose();
    buffer.dispose();
    return image;
  }
}
