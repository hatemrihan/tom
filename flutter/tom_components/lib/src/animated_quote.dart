import 'dart:math' as math;
import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';

/// A quote card: a person printed on one colour, a pane of frosted glass that
/// rises over them, the words dropping into place one by one, then the pane
/// makes room for who said it. Every frame is worked out from the time.
class AnimatedQuote extends StatefulWidget {
  const AnimatedQuote({
    super.key,
    required this.quote,
    this.name = '',
    this.role = '',
    this.picture,
    this.avatar,
    this.logo,
    this.color = const Color(0xFFE92600),
    this.onColor = const Color(0xFFF4F4F4),
    this.tint = true,
    this.light = 1,
    this.pictureSize = 100,
    this.pictureX = 0,
    this.pictureY = 0,
    this.stepBack = false,
    this.drift = 4,
    this.glass = const Color(0xFF000000),
    this.glassOpacity = 0.22,
    this.blur = 4.5,
    this.radius = 7,
    this.margin = 5.4,
    this.padding = 7.4,
    this.quoteSize = 10.2,
    this.quoteWeight = FontWeight.w700,
    this.tracking = -0.045,
    this.authorSize = 3,
    this.quoteFont,
    this.authorFont = 'monospace',
    this.delay = const Duration(milliseconds: 500),
    this.rise = const Duration(milliseconds: 780),
    this.stagger = const Duration(milliseconds: 80),
    this.land = const Duration(milliseconds: 800),
    this.grow = const Duration(milliseconds: 800),
    this.rest = const Duration(milliseconds: 2400),
    this.loop = true,
  });

  /// What was said. A new line in the text is a new line in the card.
  final String quote;

  /// Who said it.
  final String name;

  /// A second line under the name.
  final String role;

  /// The person, best with no background. Give an [Image] `fit: BoxFit.cover`.
  final Widget? picture;

  /// The small picture beside the name.
  final Widget? avatar;

  /// Bottom right corner of the card.
  final Widget? logo;

  /// Colour of the background. The picture is printed on it.
  final Color color;

  /// Colour of the words.
  final Color onColor;

  /// Print the picture in the background colour. Off, it keeps its own colours.
  final bool tint;

  /// How light the printed picture is, from 0 to 2.
  final double light;

  /// Size of the picture, as a percentage of the frame.
  final double pictureSize;

  /// Moves the picture sideways, as a percentage of the frame.
  final double pictureX;

  /// Moves the picture down, as a percentage of the frame.
  final double pictureY;

  /// Let the picture fill the frame first and step back to that size and place
  /// as the glass rises. For a photo that is not full length.
  final bool stepBack;

  /// How much the picture comes closer over the whole length, as a percentage.
  final double drift;

  /// Colour of the glass.
  final Color glass;

  /// How much of the glass colour there is, from 0 to 1.
  final double glassOpacity;

  /// Blur behind the glass. This and the sizes below are percentages of the
  /// shorter side.
  final double blur;
  final double radius;
  final double margin;
  final double padding;

  /// Size of the quote. A long one is made to fit.
  final double quoteSize;
  final FontWeight quoteWeight;

  /// Space between the letters of the quote, in ems.
  final double tracking;

  /// Size of the name.
  final double authorSize;

  /// Font family of the quote. The app's own when left out.
  final String? quoteFont;

  /// Font family of the name.
  final String? authorFont;

  /// How long only the picture shows first.
  final Duration delay;

  /// How long the card takes to rise.
  final Duration rise;

  /// Time between one word and the next.
  final Duration stagger;

  /// How long each word takes to settle.
  final Duration land;

  /// How long the card takes to make room for the name.
  final Duration grow;

  /// How long it all stays at the end.
  final Duration rest;
  final bool loop;

  @override
  State<AnimatedQuote> createState() => _AnimatedQuoteState();
}

class _AnimatedQuoteState extends State<AnimatedQuote>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this);
  bool _still = false;

  static double _ms(Duration d) => d.inMicroseconds / 1000;

  List<List<String>> get _lines => [
    for (final line in widget.quote.split('\n'))
      if (line.trim().isNotEmpty) line.trim().split(RegExp(r'\s+')),
  ];

  bool get _author =>
      widget.name.isNotEmpty ||
      widget.role.isNotEmpty ||
      widget.avatar != null ||
      widget.logo != null;

  /// The first word comes while the card is still rising.
  double get _wordsAt => _ms(widget.delay) + _ms(widget.rise) * 0.36;
  double get _lastAt =>
      _wordsAt +
      math.max(0, _lines.fold(0, (n, line) => n + line.length) - 1) *
          _ms(widget.stagger);
  double get _growAt =>
      math.max(_lastAt + 150, _ms(widget.delay) + _ms(widget.rise));

  /// The picture, the name, the second line, then the logo.
  double get _authorAt => _growAt + _ms(widget.grow) * 0.39;
  double get _restAt => _author
      ? math.max(
          _growAt + _ms(widget.grow),
          _authorAt + _ms(widget.stagger) * 5 + _ms(widget.land) * 0.6,
        )
      : math.max(
          _ms(widget.delay) + _ms(widget.rise),
          _lastAt + _ms(widget.land) * 0.8,
        );
  double get _total => _restAt + _ms(widget.rest);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _play();
  }

  @override
  void didUpdateWidget(AnimatedQuote old) {
    super.didUpdateWidget(old);
    _play();
  }

  /// With animations turned off the finished card stands still.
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

  /// Arabic and Hebrew are set from the right.
  static final _rightToLeft = RegExp(
    r'^[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]',
  );
  static TextDirection _directionOf(String text) =>
      _rightToLeft.hasMatch(text) ? TextDirection.rtl : TextDirection.ltr;

  @override
  Widget build(BuildContext context) => Semantics(
    label: [
      widget.quote.replaceAll('\n', ' '),
      widget.name,
      widget.role,
    ].where((s) => s.isNotEmpty).join(' '),
    excludeSemantics: true,
    child: ClipRect(
      child: ColoredBox(
        color: widget.color,
        child: LayoutBuilder(
          builder: (context, box) {
            final size = box.biggest;
            final base = DefaultTextStyle.of(context).style.merge(
              TextStyle(
                color: widget.onColor,
                leadingDistribution: TextLeadingDistribution.even,
                decoration: TextDecoration.none,
              ),
            );
            final style = _fit(base, size);
            final picture = _printed();
            return AnimatedBuilder(
              animation: _clock,
              builder: (context, _) => _frame(
                _still ? _restAt : _clock.value * _total,
                size,
                base,
                style,
                picture,
              ),
            );
          },
        ),
      ),
    ),
  );

  /// A dark place in the picture stays dark, a light one takes the colour.
  Widget? _printed() {
    final picture = widget.picture;
    if (picture == null || !widget.tint) return picture;
    const r = 0.2126, g = 0.7152, b = 0.0722;
    final c = widget.color;
    List<double> row(double part) => [
      for (final weight in const [r, g, b]) weight * part * widget.light,
      0,
      0,
    ];
    return ColorFiltered(
      colorFilter: ColorFilter.matrix([
        ...row(c.r),
        ...row(c.g),
        ...row(c.b),
        ...const [0, 0, 0, 1, 0],
      ]),
      child: picture,
    );
  }

  /// A long quote is set smaller until the finished card leaves some of the
  /// picture showing.
  TextStyle _fit(TextStyle base, Size size) {
    final unit = size.shortestSide / 100;
    final inside = math.max(
      1.0,
      size.width - (widget.margin + widget.padding) * 2 * unit,
    );
    final foot = _author
        ? (8 + math.max(5.9, widget.authorSize * 2.4)) * unit
        : 0.0;
    final room =
        size.height * (widget.picture == null ? 0.8 : 0.56) -
        widget.padding * 2 * unit -
        foot;
    var em = widget.quoteSize * unit;
    final joined = widget.quote.contains(RegExp(r'[\u0600-\u08FF]'));
    TextStyle at(double em) => base.copyWith(
      fontFamily: widget.quoteFont,
      fontSize: em,
      fontWeight: widget.quoteWeight,
      // Arabic letters join, so they are not pulled together, and the lines
      // need more air.
      letterSpacing: joined ? 0 : widget.tracking * em,
      height: joined ? 1.2 : 0.95,
    );
    final painter = TextPainter(textDirection: _directionOf(widget.quote));
    for (var i = 0; i < 60 && em > 1; i++) {
      final style = at(em);
      painter
        ..text = TextSpan(
          text: _lines.map((line) => line.join(' ')).join('\n'),
          style: style,
        )
        ..layout(maxWidth: inside);
      final tall = painter.height;
      var widest = 0.0;
      for (final word in _lines.expand((line) => line)) {
        painter
          ..text = TextSpan(text: word, style: style)
          ..layout();
        widest = math.max(widest, painter.width);
      }
      if (tall <= room && widest <= inside) break;
      em *= 0.96;
    }
    painter.dispose();
    return at(em);
  }

  static double _spaceIn(TextStyle style) {
    double width(String text) {
      final painter = TextPainter(
        text: TextSpan(text: text, style: style),
        textDirection: TextDirection.ltr,
      )..layout();
      final width = painter.width;
      painter.dispose();
      return width;
    }

    return math.max(0, width('n n') - width('nn'));
  }

  /// The card moves on one curve.
  static const _curve = Cubic(0.6, 0, 0.2, 1);
  static double _part(double t, double at, double length) =>
      ((t - at) / math.max(1, length)).clamp(0.0, 1.0);

  Widget _frame(
    double t,
    Size size,
    TextStyle base,
    TextStyle style,
    Widget? picture,
  ) {
    final unit = size.shortestSide / 100;
    final em = style.fontSize!;
    final risen = _curve.transform(
      _part(t, _ms(widget.delay), _ms(widget.rise)),
    );
    final grown = _curve.transform(_part(t, _growAt, _ms(widget.grow)));
    final stagger = _ms(widget.stagger);
    final land = _ms(widget.land);

    /// Something that is suddenly there, a little low, and settles.
    Widget drop(double at, double distance, Widget child) => Opacity(
      opacity: t < at ? 0 : 1,
      child: Transform.translate(
        offset: Offset(
          0,
          t >= at + land
              ? 0
              : distance *
                    math.pow(2, -10 * math.max(0, t - at) / math.max(1, land)),
        ),
        child: child,
      ),
    );

    // It starts after the glass, and its edges melt into the colour as soon as
    // it lifts. In a wide frame it steps back further.
    final rise = _ms(widget.rise);
    final back = widget.stepBack
        ? _curve.transform(
            _part(t, _ms(widget.delay) + rise * 0.25, rise * 1.6),
          )
        : 1.0;
    final wide = widget.stepBack
        ? math.min(1.0, 0.8 * size.height / math.max(1, size.width))
        : 1.0;
    final soft = math.min(1.0, back * 8);
    final zoom =
        (1 + (widget.pictureSize / 100 * wide - 1) * back) *
        (1 + widget.drift / 100 * t / _total);
    var said = 0;
    final space = _spaceIn(style);
    final author = base.copyWith(
      fontFamily: widget.authorFont,
      fontSize: widget.authorSize * unit,
      height: 1.2,
      fontWeight: FontWeight.w400,
      letterSpacing: 0,
    );
    final margin = widget.margin * unit;

    return Stack(
      fit: StackFit.expand,
      clipBehavior: Clip.hardEdge,
      children: [
        if (picture != null)
          // In a wide frame the whole photo is kept, below the frame, so
          // stepping back has more to show.
          Positioned(
            left: 0,
            right: 0,
            top: 0,
            height: size.height / wide,
            child: Transform(
              alignment: Alignment.topCenter,
              transform: Matrix4.identity()
                ..setEntry(0, 0, zoom)
                ..setEntry(1, 1, zoom)
                ..setEntry(0, 3, size.width * widget.pictureX / 100 * back)
                ..setEntry(1, 3, size.height * widget.pictureY / 100 * back),
              filterQuality: FilterQuality.medium,
              child: widget.stepBack && back > 0
                  ? ShaderMask(
                      blendMode: BlendMode.dstIn,
                      shaderCallback: LinearGradient(
                        begin: Alignment.bottomCenter,
                        end: Alignment.topCenter,
                        colors: const [Color(0x00000000), Color(0xFF000000)],
                        stops: [0, 0.35 * soft],
                      ).createShader,
                      child: ShaderMask(
                        blendMode: BlendMode.dstIn,
                        shaderCallback: LinearGradient(
                          colors: const [
                            Color(0x00000000),
                            Color(0xFF000000),
                            Color(0xFF000000),
                            Color(0x00000000),
                          ],
                          stops: [0, 0.12 * soft, 1 - 0.12 * soft, 1],
                        ).createShader,
                        child: picture,
                      ),
                    )
                  : picture,
            ),
          ),
        if (risen > 0)
          Positioned(
            left: margin,
            right: margin,
            bottom: margin,
            child: Transform.translate(
              offset: Offset(0, margin * (1 - risen)),
              child: FractionalTranslation(
                translation: Offset(0, 1 - risen),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(widget.radius * unit),
                  child: BackdropFilter(
                    enabled: widget.blur > 0,
                    filter: ImageFilter.blur(
                      sigmaX: widget.blur * unit,
                      sigmaY: widget.blur * unit,
                      tileMode: TileMode.clamp,
                    ),
                    child: ColoredBox(
                      color: widget.glass.withValues(
                        alpha: widget.glassOpacity.clamp(0.0, 1.0),
                      ),
                      child: Stack(
                        children: [
                          // A little light along the lower edge of the glass.
                          Positioned(
                            left: 0,
                            right: 0,
                            bottom: 0,
                            height: 8 * unit,
                            child: const DecoratedBox(
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: Alignment.bottomCenter,
                                  end: Alignment.topCenter,
                                  colors: [
                                    Color(0x0FFFFFFF),
                                    Color(0x00FFFFFF),
                                  ],
                                ),
                              ),
                            ),
                          ),
                          Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: widget.padding * unit,
                              vertical: math.max(
                                0,
                                widget.padding * unit - em * 0.1,
                              ),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Directionality(
                                  textDirection: _directionOf(widget.quote),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      for (final line in _lines)
                                        Wrap(
                                          spacing: space,
                                          children: [
                                            for (final word in line)
                                              drop(
                                                _wordsAt + said++ * stagger,
                                                em * 0.42,
                                                Text(
                                                  word,
                                                  style: style,
                                                  softWrap: false,
                                                  textScaler:
                                                      TextScaler.noScaling,
                                                ),
                                              ),
                                          ],
                                        ),
                                    ],
                                  ),
                                ),
                                if (_author)
                                  Align(
                                    alignment: Alignment.topCenter,
                                    heightFactor: grown,
                                    child: _signed(
                                      unit,
                                      em,
                                      author,
                                      drop,
                                      stagger,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  /// The small picture, the name with its second line, and the logo.
  Widget _signed(
    double unit,
    double em,
    TextStyle style,
    Widget Function(double at, double distance, Widget child) drop,
    double stagger,
  ) => Directionality(
    textDirection: _directionOf('${widget.name}${widget.role}'),
    child: Padding(
      padding: EdgeInsets.only(top: math.max(0, 8 * unit - em * 0.1)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Row(
              children: [
                if (widget.avatar != null)
                  Padding(
                    padding: EdgeInsetsDirectional.only(end: 2.9 * unit),
                    child: drop(
                      _authorAt,
                      2.6 * unit,
                      SizedBox.square(
                        dimension: 5.9 * unit,
                        child: widget.avatar,
                      ),
                    ),
                  ),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (final (i, line) in [
                        widget.name,
                        widget.role,
                      ].indexed)
                        if (line.isNotEmpty)
                          drop(
                            _authorAt + stagger * 1.25 * (i + 1),
                            2.6 * unit,
                            Text(
                              line.toUpperCase(),
                              style: style,
                              textScaler: TextScaler.noScaling,
                            ),
                          ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          if (widget.logo != null)
            Padding(
              padding: EdgeInsetsDirectional.only(start: 4 * unit),
              child: drop(
                _authorAt + stagger * 5,
                2.6 * unit,
                SizedBox(height: 5.9 * unit, child: widget.logo),
              ),
            ),
        ],
      ),
    ),
  );
}
