import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Presents a project: two words change sides and lines while eight pictures,
/// paired corner to corner, trade places and sizes around them. It ends as it
/// began, so it loops without a seam. Every frame is worked out from the time.
class ProjectShowcase extends StatefulWidget {
  const ProjectShowcase({
    super.key,
    required this.pictures,
    this.first = 'NEW',
    this.second = 'PROJECT',
    this.color = const Color(0xFFFFFFFF),
    this.onColor = const Color(0xFF001713),
    this.wordSize = 13,
    this.wordWeight = FontWeight.w400,
    this.wordFont,
    this.tracking = -0.03,
    this.lineGap = 1,
    this.margin = 5,
    this.radius = 0,
    this.grayscale = 0,
    this.enter = const Duration(milliseconds: 1000),
    this.swap = const Duration(milliseconds: 780),
    this.turn = const Duration(milliseconds: 980),
    this.leave = const Duration(milliseconds: 555),
    this.fade = const Duration(milliseconds: 150),
    this.hold = Duration.zero,
    this.rest = const Duration(milliseconds: 210),
    this.loop = true,
  });

  /// Eight pictures, two by two: top left, top right, bottom left, bottom
  /// right. Give an [Image] `fit: BoxFit.cover`. With fewer, they are used again.
  final List<Widget> pictures;

  /// The word that starts on the left.
  final String first;

  /// The word that starts on the right.
  final String second;

  /// Colour of the background.
  final Color color;

  /// Colour of the words.
  final Color onColor;

  /// Size of the words, as a percentage of the shorter side. A long word is
  /// made to fit.
  final double wordSize;
  final FontWeight wordWeight;

  /// Font family of the words. The app's own when left out.
  final String? wordFont;

  /// Space between the letters, in ems.
  final double tracking;

  /// Distance between the two lines. 1 is as designed.
  final double lineGap;

  /// Space between the words and the sides, as a percentage of the width.
  final double margin;

  /// Roundness of the pictures, as a percentage of the shorter side.
  final double radius;

  /// How black and white the pictures are, from 0 to 1.
  final double grayscale;

  /// How long the pictures take to arrive.
  final Duration enter;

  /// How long the first change of places takes.
  final Duration swap;

  /// How long the second change of places takes.
  final Duration turn;

  /// How long the pictures take to go.
  final Duration leave;

  /// How long each picture takes to fade in or out.
  final Duration fade;

  /// How long each arrangement stands still.
  final Duration hold;

  /// How long only the words show at the end.
  final Duration rest;

  /// Start again at the end. When off, it stops on the last arrangement.
  final bool loop;

  @override
  State<ProjectShowcase> createState() => _ProjectShowcaseState();
}

class _ProjectShowcaseState extends State<ProjectShowcase>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  bool _still = false;

  static double _ms(Duration d) => d.inMicroseconds / 1000;

  double get _swapAt => _ms(widget.enter) + 10 + _ms(widget.hold);

  /// The words set off for the second change before the pictures have settled.
  double get _turnAt => _swapAt + _ms(widget.swap) * 0.878 + _ms(widget.hold);
  double get _leaveAt => _turnAt + _ms(widget.turn) + 60 + _ms(widget.hold);
  double get _end => widget.loop && !_still
      ? _leaveAt + _ms(widget.leave) + _ms(widget.rest)
      : _leaveAt;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(ProjectShowcase old) {
    super.didUpdateWidget(old);
    _play();
  }

  /// With animations turned off the last arrangement stands still.
  void _play() {
    final length = Duration(microseconds: (_end * 1000).round());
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
  Widget build(BuildContext context) => Semantics(
    label: '${widget.first} ${widget.second}',
    excludeSemantics: true,
    child: ClipRect(
      child: ColoredBox(
        color: widget.color,
        child: LayoutBuilder(
          builder: (context, box) {
            final size = box.biggest;
            final words = _Words.fit(
              [widget.first, widget.second],
              DefaultTextStyle.of(context).style.merge(
                TextStyle(
                  fontFamily: widget.wordFont,
                  fontWeight: widget.wordWeight,
                  color: widget.onColor,
                  height: 1,
                  leadingDistribution: TextLeadingDistribution.even,
                  decoration: TextDecoration.none,
                ),
              ),
              tracking: widget.tracking,
              size: size.shortestSide * widget.wordSize / 100,
              room: size.width * (1 - widget.margin / 50),
            );
            // Built once, so the pictures are not made again for every frame.
            final pictures = [
              if (widget.pictures.isNotEmpty)
                for (var i = 0; i < _slots.length; i++)
                  _toned(widget.pictures[i % widget.pictures.length]),
            ];
            return AnimatedBuilder(
              animation: _clock,
              builder: (context, _) =>
                  _frame(_clock.value * _end, size, words, pictures),
            );
          },
        ),
      ),
    ),
  );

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

  /// Everything moves on one curve.
  static const _curve = Cubic(0.5, 0, 0.05, 1);

  static double _part(double t, double at, double length) =>
      ((t - at) / math.max(1, length)).clamp(0.0, 1.0);

  Widget _frame(double t, Size size, _Words words, List<Widget> pictures) {
    final starts = [0.0, _swapAt, _turnAt, _leaveAt];
    final lengths = [
      _ms(widget.enter),
      _ms(widget.swap),
      _ms(widget.turn),
      _ms(widget.leave),
    ];

    /// How far along each of the four moves is, for something that takes these
    /// parts of them.
    List<double> progress(List<(double, double)> moves) => [
      for (final (i, (from, to)) in moves.indexed)
        _curve.transform(
          _part(t, starts[i] + from * lengths[i], (to - from) * lengths[i]),
        ),
    ];

    /// One number on its way through the five arrangements.
    double along(List<double> values, List<double> done) {
      var sum = values[0];
      for (final (i, p) in done.indexed) {
        sum += (values[i + 1] - values[i]) * p;
      }
      return sum;
    }

    final fade = _ms(widget.fade);
    Widget place(_Slot slot, Widget picture) {
      final done = progress(slot.moves);
      final (inAt, outAt) = slot.fades;
      final seen =
          _part(t, inAt * lengths[0], math.min(fade, (1 - inAt) * lengths[0])) *
          (1 -
              _part(
                t,
                _leaveAt + outAt * lengths[3],
                math.min(fade, (1 - outAt) * lengths[3]),
              ));
      // Laid out at its largest and scaled down from there, so it moves
      // smoothly and stays sharp.
      final (_, _, width, height) = slot.places.reduce(
        (a, b) => b.$3 > a.$3 ? b : a,
      );
      final scale = along([for (final p in slot.places) p.$3], done) / width;
      final x = along([for (final p in slot.places) p.$1], done) / 100;
      final y = along([for (final p in slot.places) p.$2], done) / 100;
      final corner = widget.radius / 100 * size.shortestSide / scale;
      return Positioned(
        left: 0,
        top: 0,
        width: size.width * width / 100,
        height: size.height * height / 100,
        child: Transform(
          transform: Matrix4.identity()
            ..setEntry(0, 0, scale)
            ..setEntry(1, 1, scale)
            ..setEntry(0, 3, size.width * x)
            ..setEntry(1, 3, size.height * y),
          filterQuality: FilterQuality.medium,
          child: Opacity(
            opacity: seen,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(corner),
              child: picture,
            ),
          ),
        ),
      );
    }

    final done = progress(const [_whole, (0.141, 0.869), _whole, _whole]);
    final margin = size.width * widget.margin / 100;
    final em = words.style.fontSize!;
    Widget word(int i, List<double> sides, List<double> lines) => Positioned(
      left: 0,
      top: 0,
      child: Transform.translate(
        offset: Offset(
          margin +
              (size.width - margin * 2 - words.widths[i]) * along(sides, done),
          size.height * 0.498 +
              (along(lines, done) * widget.lineGap - 0.5) * em,
        ),
        child: Text(
          words.words[i],
          style: words.style,
          softWrap: false,
          textScaler: TextScaler.noScaling,
        ),
      ),
    );

    return Stack(
      fit: StackFit.expand,
      children: [
        for (final (i, picture) in pictures.indexed) place(_slots[i], picture),
        word(
          0,
          const [0, 0.985, 0.985, 0, 0],
          const [-0.465, -0.43, 0.405, 0.405, -0.465],
        ),
        word(
          1,
          const [1, 0, 0, 1, 1],
          const [0.465, 0.455, -0.38, -0.38, 0.465],
        ),
      ],
    );
  }
}

/// The two words at one size, small enough for the longer one to fit.
class _Words {
  const _Words(this.words, this.widths, this.style);

  factory _Words.fit(
    List<String> words,
    TextStyle style, {
    required double tracking,
    required double size,
    required double room,
  }) {
    const known = 100.0;
    final widths = [
      for (final word in words) _measure(word, style, known, tracking),
    ];
    final longest = widths.reduce(math.max);
    final em = math.max(
      0.1,
      longest > 0 ? math.min(size, room / longest) : size,
    );
    return _Words(words, [
      for (final w in widths) w * em,
    ], style.copyWith(fontSize: em, letterSpacing: tracking * em));
  }

  /// In ems.
  static double _measure(
    String word,
    TextStyle style,
    double known,
    double tracking,
  ) {
    final painter = TextPainter(
      text: TextSpan(
        text: word,
        style: style.copyWith(fontSize: known, letterSpacing: tracking * known),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    final width = painter.width;
    painter.dispose();
    // The space after the last letter is not part of the word.
    return math.max(0, width / known - tracking);
  }

  final List<String> words;
  final List<double> widths;
  final TextStyle style;
}

/// Where one picture goes, and when.
class _Slot {
  const _Slot(this.moves, this.fades, this.places);

  /// The part of each of the four moves it takes, from 0 to 1.
  final List<(double, double)> moves;

  /// When it starts to fade in, as a share of the first move, and out, as a
  /// share of the last.
  final (double, double) fades;

  /// Left, top, width and height in percent of the frame: as it appears, the
  /// three arrangements, and as it goes.
  final List<(double, double, double, double)> places;
}

const _whole = (0.0, 1.0);
const _early = [(0.02, 0.775), _whole, (0.102, 0.908), _whole];
const _late = [(0.115, 0.87), (0.068, 0.936), (0.102, 0.908), _whole];

/// The pictures go in pairs, and the two of a pair touch at a corner.
const _slots = [
  // Top left.
  _Slot(
    _late,
    (0.065, 0.49),
    [
      (0, 17.83, 15.2, 20.27),
      (0, 4.72, 15.2, 20.27),
      (0, 4.72, 20.82, 27.76),
      (0, 5.86, 20.82, 27.76),
      (0, 20.92, 9.52, 12.7),
    ],
  ),
  _Slot(
    _late,
    (0.27, 0.43),
    [
      (15.2, 2.93, 10, 13.33),
      (15.2, 24.99, 10, 13.33),
      (20.82, 32.48, 4.39, 5.86),
      (20.82, 0, 4.39, 5.86),
      (9.52, 0, 15.69, 20.92),
    ],
  ),
  // Top right.
  _Slot(
    _early,
    (0.167, 0.24),
    [
      (61.11, 20.11, 11.4, 8.3),
      (61.11, 4.6, 32.69, 23.81),
      (49.57, 4.6, 32.69, 23.81),
      (49.57, 1.02, 11.78, 8.58),
      (49.57, 24.42, 11.78, 8.58),
    ],
  ),
  _Slot(
    _early,
    (0.245, 0.6),
    [
      (28.42, 28.41, 32.69, 23.81),
      (49.6, 28.41, 11.51, 8.38),
      (82.26, 28.41, 11.51, 8.38),
      (61.35, 8.95, 32.69, 23.81),
      (77.84, 12.37, 32.69, 23.81),
    ],
  ),
  // Bottom left.
  _Slot(
    _late,
    (0.44, 0.15),
    [
      (5.01, 94.83, 6.59, 5.49),
      (5.01, 81.73, 21.92, 18.27),
      (5.01, 69.15, 21.92, 18.27),
      (26.17, 66.3, 6.62, 5.52),
      (26.17, 77.5, 6.62, 5.52),
    ],
  ),
  _Slot(
    _late,
    (0.11, 0.49),
    [
      (11.6, 66.42, 21.31, 28.41),
      (26.93, 69.11, 9.46, 12.62),
      (26.93, 87.42, 9.46, 12.62),
      (5.01, 71.82, 21.16, 28.21),
      (5.01, 57.7, 21.16, 28.21),
    ],
  ),
  // Bottom right.
  _Slot(
    _late,
    (0.17, 0.34),
    [
      (60.45, 56.29, 18.12, 15.1),
      (58.09, 61.42, 35.04, 29.2),
      (58.09, 70.75, 35.04, 29.2),
      (58.09, 89.86, 14.16, 11.8),
      (94.46, 89.86, 14.16, 11.8),
    ],
  ),
  _Slot(
    _late,
    (0.065, 0.24),
    [
      (78.57, 71.39, 21.43, 28.57),
      (93.13, 90.62, 6.87, 9.16),
      (93.13, 61.59, 6.87, 9.16),
      (72.25, 61.11, 21.56, 28.75),
      (36.3, 61.11, 21.56, 28.75),
    ],
  ),
];
