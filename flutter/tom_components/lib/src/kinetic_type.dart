import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// The things that can stand in for a word.
enum KineticObject { can, rook, pawn, lemon, key, lens }

enum _Kind {
  // How long each lasts when it does not say, in sixteenth notes.
  object(8),
  desktop(5),
  typing(4),
  stack(5),
  balls(10),
  rings(8),
  assemble(8),
  build(6),
  smear(3),
  symbols(6),
  script(8),
  orbit(6),
  blocks(8),
  keys(5),
  huge(6),
  tags(10),
  title(7),
  lines(7),
  credit(14);

  const _Kind(this.steps);
  final double steps;

  /// The same in seconds, at the tempo the movements were made for.
  double get end => steps * 60 / 128 / 4;
}

/// One scene of a [KineticType] film. `steps` is how long it lasts, in sixteenth
/// notes: 4 is one beat.
@immutable
class KineticScene {
  /// A letter, an object standing in for a word, and the rest: i [can] do.
  const KineticScene.object({
    String before = '',
    KineticObject object = KineticObject.can,
    String after = '',
    double? steps,
  }) : this._(_Kind.object, steps, a: before, thing: object, b: after);

  /// A selected word on a messy desktop of folders and photos.
  const KineticScene.desktop({required String word, double? steps})
    : this._(_Kind.desktop, steps, a: word);

  /// Words typed at a cursor.
  const KineticScene.typing({required String text, double? steps})
    : this._(_Kind.typing, steps, a: text);

  /// Two words piled up, every letter in another typeface.
  const KineticScene.stack({
    required String top,
    required String bottom,
    double? steps,
  }) : this._(_Kind.stack, steps, a: top, b: bottom);

  /// Letters on black balls that drop into a pile. Start a new line for the
  /// lower row.
  const KineticScene.balls({
    required String text,
    String word = '',
    double? steps,
  }) : this._(_Kind.balls, steps, a: text, b: word);

  /// Rings of text turning around a keyboard key.
  const KineticScene.rings({
    required String text,
    String label = '',
    double? steps,
  }) : this._(_Kind.rings, steps, a: text, b: label);

  /// A word put together from odd letters, with a magnifier, a badge and a stamp.
  const KineticScene.assemble({
    required String word,
    String badge = '',
    String stamp = '',
    double? steps,
  }) : this._(_Kind.assemble, steps, a: word, b: badge, c: stamp);

  /// The start of a word, an object in braces, then the whole word.
  const KineticScene.build({
    required String start,
    KineticObject object = KineticObject.rook,
    required String word,
    double? steps,
  }) : this._(_Kind.build, steps, a: start, thing: object, b: word);

  /// A word that tears in and out, then an emoji.
  const KineticScene.smear({
    required String word,
    String emoji = '',
    double? steps,
  }) : this._(_Kind.smear, steps, a: word, b: emoji);

  /// Quick single signs, then an object in braces.
  const KineticScene.symbols({
    required List<String> symbols,
    KineticObject? object,
    double? steps,
  }) : this._(_Kind.symbols, steps, list: symbols, thing: object);

  /// Three words, each arriving its own way, around a key.
  const KineticScene.script({
    required List<String> words,
    String label = '',
    double? steps,
  }) : this._(_Kind.script, steps, list: words, a: label);

  /// A chat bubble with folders circling it.
  const KineticScene.orbit({required String text, double? steps})
    : this._(_Kind.orbit, steps, a: text);

  /// Four letters on tiles that echo outwards.
  const KineticScene.blocks({required String letters, double? steps})
    : this._(_Kind.blocks, steps, a: letters);

  /// A word spelled on keys, then a word that hops.
  const KineticScene.keys({
    required String letters,
    String word = '',
    double? steps,
  }) : this._(_Kind.keys, steps, a: letters, b: word);

  /// One word, far too big.
  const KineticScene.huge({required String word, double? steps})
    : this._(_Kind.huge, steps, a: word);

  /// Two words that get covered in name tags.
  const KineticScene.tags({
    String before = '',
    required String word,
    List<String> tags = const [],
    double? steps,
  }) : this._(_Kind.tags, steps, a: before, b: word, list: tags);

  /// A title whose letters try on typefaces until they settle.
  const KineticScene.title({
    required String title,
    String line = '',
    double? steps,
  }) : this._(_Kind.title, steps, a: title, b: line);

  /// Small lines of text.
  const KineticScene.lines({required List<String> lines, double? steps})
    : this._(_Kind.lines, steps, list: lines);

  /// A key with your picture on it, and a line or more beneath.
  const KineticScene.credit({List<String> lines = const [], double? steps})
    : this._(_Kind.credit, steps, list: lines);

  const KineticScene._(
    this._kind,
    this.steps, {
    this._a = '',
    this._b = '',
    this._c = '',
    this._list = const [],
    this._thing,
  });

  /// How long it lasts, in sixteenth notes. Its usual length when left out.
  final double? steps;
  final _Kind _kind;
  final String _a, _b, _c;
  final List<String> _list;
  final KineticObject? _thing;
}

/// The film you get when you pass no scenes.
const kineticScenes = <KineticScene>[
  KineticScene.object(before: 'i', after: 'do'),
  KineticScene.desktop(word: 'motion'),
  KineticScene.typing(text: 'with...'),
  KineticScene.stack(top: 'only', bottom: 'code'),
  KineticScene.balls(text: 'NOT A\nVIDEO', word: 'motion'),
  KineticScene.rings(text: 'Keep it moving.', label: 'keep\ngoing'),
  KineticScene.assemble(word: 'motion', badge: '+', stamp: 'ON'),
  KineticScene.build(start: 'Every', word: 'Everything'),
  KineticScene.smear(word: 'MOVES', emoji: '👉'),
  KineticScene.symbols(symbols: ['*', '?', '@'], object: KineticObject.pawn),
  KineticScene.script(words: ['كل', 'شيء', 'يتحرك'], label: '«'),
  KineticScene.orbit(text: 'one more?'),
  KineticScene.blocks(letters: 'PLAY'),
  KineticScene.keys(letters: 'it', word: 'again'),
  KineticScene.huge(word: 'LOUD'),
  KineticScene.object(before: 'i', after: 'do', steps: 7),
  KineticScene.assemble(word: 'motion', badge: '+', stamp: 'ON', steps: 7),
  KineticScene.build(
    start: 'Every',
    object: KineticObject.lemon,
    word: 'Everything',
  ),
  KineticScene.tags(
    before: 'for',
    word: 'everyone',
    tags: [
      'makers',
      'you',
      'studios',
      'poets',
      'coders',
      'teams',
      'shops',
      'friends',
    ],
  ),
  KineticScene.title(title: 'motion:', line: 'kinetic type, drawn in code'),
  KineticScene.lines(
    lines: [
      'Every frame is worked out from the time.',
      'Every sound is made on the spot.',
      'Nothing here is a recording.',
    ],
  ),
  KineticScene.credit(lines: ['Put your own picture on it', 'tomm.one']),
];

typedef _Placed = ({KineticScene scene, double start, double ms});

/// When each scene begins and how long it lasts, in ms.
(List<_Placed>, double) _place(List<KineticScene> scenes, double bpm) {
  final note = 60000 / math.max(20.0, bpm) / 4;
  var start = 0.0;
  final placed = <_Placed>[];
  for (final scene in scenes) {
    final ms = math.max(0.25, scene.steps ?? scene._kind.steps) * note;
    placed.add((scene: scene, start: start, ms: ms));
    start += ms;
  }
  return (placed, start);
}

/// How long a film lasts.
Duration kineticDuration({
  List<KineticScene> scenes = kineticScenes,
  double bpm = 128,
}) => Duration(microseconds: (_place(scenes, bpm).$2 * 1000).round());

/// An 18 second type film. Words come as letters, objects, folders, balls, rings
/// and keys, all cut to one beat. Every frame is worked out from the time alone.
///
/// Flutter has no sound player of its own, so [onSound] hands you the sound of
/// the film as a WAV file, to play with the audio package you use.
class KineticType extends StatefulWidget {
  const KineticType({
    super.key,
    this.scenes = kineticScenes,
    this.photos = const [],
    this.focus = const (0.5, 0.4, 1.4),
    this.bpm = 128,
    this.ink = const Color(0xFF141214),
    this.paper = const Color(0xFFF5F3F5),
    this.bright = const Color(0xFFFFFFFF),
    this.folder = const Color(0xFF5CC8FA),
    this.select = const Color(0xFF0A63EA),
    this.font,
    this.serif = 'Times New Roman',
    this.hand = 'Bradley Hand',
    this.volume = 0.8,
    this.beat = 0.55,
    this.loop = true,
    this.time,
    this.assets = 'https://tomm.one/art/kinetic',
    this.onSound,
    this.onStart,
    this.onEnd,
  });

  /// The film, scene by scene. Leave some out, repeat them or put them in
  /// another order.
  final List<KineticScene> scenes;

  /// Your pictures, for the photos on the desktop and the key at the end. One is
  /// enough.
  final List<ImageProvider> photos;

  /// What matters most in your pictures, a face perhaps: across and down from 0
  /// to 1, and how near to go.
  final (double, double, double) focus;

  /// The tempo. Every scene is cut to it, so a higher number makes the whole
  /// film faster.
  final double bpm;

  /// Colour of the words.
  final Color ink;

  /// Colour of the background, and the brighter one of some scenes.
  final Color paper, bright;

  /// Colour of the folders and of the selected words.
  final Color folder, select;

  /// The typeface of most words. The app's own when left out.
  final String? font;

  /// The typefaces it is mixed with. A device that has none uses its own.
  final String serif, hand;

  /// How loud the sound given to [onSound] is, and the drums and bass in it.
  /// From 0 to 1.
  final double volume, beat;

  /// Begin again at the end.
  final bool loop;

  /// Drive it yourself: the moment to show.
  final Duration? time;

  /// Where the pictures of the keys, the can and the other objects are: a web
  /// address, or a folder in your own assets.
  final String assets;

  /// Called with the sound of the whole film, as a WAV file.
  final ValueChanged<Uint8List>? onSound;

  /// Called each time the film begins: the moment to start the sound.
  final VoidCallback? onStart;

  /// Called each time the film ends.
  final VoidCallback? onEnd;

  @override
  State<KineticType> createState() => _KineticTypeState();
}

/// Keeps a picture and tells when it arrives.
class _Held {
  _Held(this.provider, ImageConfiguration config, VoidCallback arrived) {
    _stream = provider.resolve(config);
    _listener = ImageStreamListener((info, already) {
      _info?.dispose();
      _info = info;
      // One that was here already is drawn in the frame being made now.
      if (!already) arrived();
    }, onError: (_, _) {});
    _stream.addListener(_listener);
  }
  final ImageProvider provider;
  late final ImageStream _stream;
  late final ImageStreamListener _listener;
  ImageInfo? _info;
  ui.Image? get image => _info?.image;
  void dispose() {
    _stream.removeListener(_listener);
    _info?.dispose();
  }
}

class _KineticTypeState extends State<KineticType>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this)
    ..addStatusListener(_onStatus);
  final _letters = _Letters();
  final _things = <String, _Held>{};
  var _photos = <_Held>[];
  bool _still = false;
  bool _large = false;
  int _asked = 0;
  late List<_Placed> _film;
  late double _length;

  @override
  void initState() {
    super.initState();
    _cut();
    // A font that arrives late is drawn as soon as it is here.
    PaintingBinding.instance.systemFonts.addListener(_rewrite);
    _makeSound();
  }

  void _cut() {
    final (film, length) = _place(widget.scenes, widget.bpm);
    _film = film;
    _length = length;
  }

  void _rewrite() => setState(_letters.forget);
  void _arrived() {
    if (mounted) setState(() {});
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    if (_photos.isEmpty) _loadPhotos();
    _play();
  }

  @override
  void didUpdateWidget(KineticType old) {
    super.didUpdateWidget(old);
    _cut();
    if (!listEquals(old.photos, widget.photos)) _loadPhotos();
    if (old.assets != widget.assets) _dropThings();
    if (!listEquals(old.scenes, widget.scenes) ||
        old.bpm != widget.bpm ||
        old.volume != widget.volume ||
        old.beat != widget.beat ||
        (old.onSound == null) != (widget.onSound == null)) {
      _makeSound();
    }
    _play();
  }

  /// The sound is worked out beside the app, so nothing on screen waits for it.
  Future<void> _makeSound() async {
    final turn = ++_asked;
    if (widget.onSound == null) return;
    final wav = await compute(_soundOf, (
      widget.scenes,
      widget.bpm,
      widget.beat,
      widget.volume,
    ));
    if (mounted && turn == _asked) widget.onSound?.call(wav);
  }

  void _loadPhotos() {
    final before = _photos;
    final config = createLocalImageConfiguration(context);
    _photos = [
      for (final photo in widget.photos) _Held(photo, config, _arrived),
    ];
    for (final one in before) {
      one.dispose();
    }
  }

  void _dropThings() {
    for (final one in _things.values) {
      one.dispose();
    }
    _things.clear();
  }

  void _loadThings(bool large) {
    if (large != _large) _dropThings();
    _large = large;
    final needed = <KineticObject>{
      for (final s in widget.scenes) ...[
        ?s._thing,
        if (s._kind == _Kind.assemble) KineticObject.lens,
        if (const {
          _Kind.rings,
          _Kind.script,
          _Kind.keys,
          _Kind.credit,
        }.contains(s._kind))
          KineticObject.key,
      ],
    };
    for (final object in needed) {
      if (_things.containsKey(object.name)) continue;
      final path =
          '${widget.assets}/${object.name}${large ? '-large' : ''}.webp';
      _things[object.name] = _Held(
        path.startsWith('http') ? NetworkImage(path) : AssetImage(path),
        createLocalImageConfiguration(context),
        _arrived,
      );
    }
  }

  /// With animations turned off, the title stands still.
  void _play() {
    if (_still || widget.time != null || _length < 1) return _clock.stop();
    final length = Duration(microseconds: (_length * 1000).round());
    if (_clock.duration == length && (_clock.isAnimating || !widget.loop)) {
      return;
    }
    final from = _clock.duration == null || _clock.isCompleted
        ? 0.0
        : _clock.value;
    _clock.duration = length;
    _clock.forward(from: from);
    if (from == 0) _tell(widget.onStart);
  }

  void _onStatus(AnimationStatus status) {
    if (status != AnimationStatus.completed) return;
    _tell(widget.onEnd);
    if (!widget.loop) return;
    _clock.forward(from: 0);
    _tell(widget.onStart);
  }

  /// Not while the page is being built, so whoever listens may change it.
  void _tell(VoidCallback? listener) {
    if (listener == null) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) listener();
    });
  }

  @override
  void dispose() {
    PaintingBinding.instance.systemFonts.removeListener(_rewrite);
    _clock.dispose();
    _letters.forget();
    _dropThings();
    for (final one in _photos) {
      one.dispose();
    }
    super.dispose();
  }

  double get _moment {
    if (_still && widget.time == null) {
      if (_film.isEmpty) return 0;
      final title = _film.firstWhere(
        (s) => s.scene._kind == _Kind.title,
        orElse: () => _film.last,
      );
      return title.start + title.ms * 0.9;
    }
    final at = widget.time == null
        ? _clock.value * _length
        : widget.time!.inMicroseconds / 1000;
    return at.clamp(0.0, math.max(0.0, _length - 0.01));
  }

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(context).style.merge(
      TextStyle(fontFamily: widget.font, decoration: TextDecoration.none),
    );
    final said = <String>{
      for (final s in widget.scenes) ...[s._a, s._b, ...s._list],
    }.where((t) => t.trim().isNotEmpty).join(', ');
    return Semantics(
      label: said.replaceAll(RegExp(r'\s+'), ' '),
      image: true,
      child: LayoutBuilder(
        builder: (context, box) {
          final pixels = MediaQuery.maybeDevicePixelRatioOf(context) ?? 1;
          // Small pictures of the objects on a phone, large ones for a big screen.
          _loadThings(
            box.biggest.isFinite && box.biggest.shortestSide * pixels > 1150,
          );
          return ClipRect(
            child: RepaintBoundary(
              child: CustomPaint(
                size: Size.infinite,
                painter: _Film(this, style),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _Film extends CustomPainter {
  _Film(this.state, this.style) : super(repaint: state._clock);
  final _KineticTypeState state;
  final TextStyle style;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final of = state.widget;
    if (state._film.isEmpty) return;
    final now = state._moment;
    final one = state._film.lastWhere(
      (s) => now >= s.start,
      orElse: () => state._film.first,
    );
    final scene = one.scene, kind = scene._kind;
    final q = (now - one.start) / one.ms * kind.end;
    var paper = kind == _Kind.balls || kind == _Kind.rings
        ? of.bright
        : of.paper;
    if (kind == _Kind.symbols) {
      final slot = _slot(scene);
      final i = (q / slot).floor();
      if (i < scene._list.length && i.isOdd) paper = of.ink;
    }
    canvas.drawRect(Offset.zero & size, Paint()..color = paper);
    final kit = _Kit(canvas, size, of, style, state._letters, [
      for (final photo in state._photos) photo.image,
    ], (object) => state._things[object.name]?.image);
    canvas
      ..save()
      ..translate(size.width / 2, size.height / 2)
      ..scale(kit.unit);
    kit.draw(scene, q, kind.end);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_Film old) => true;
}

/* ------------------------------- small maths ------------------------------ */

const _tau = math.pi * 2;
double _clamp(double n, [double a = 0, double b = 1]) =>
    math.min(b, math.max(a, n));
double _mix(double a, double b, double t) => a + (b - a) * t;
double _pow(double a, double b) => math.pow(a, b).toDouble();

/// From 0 to 1, starting at [a] and taking [d]: fast, then slow.
double _out(double q, double a, double d, [double p = 4]) =>
    1 - _pow(1 - _clamp((q - a) / d), p);

/// The same, slow then fast.
double _into(double q, double a, double d, [double p = 3]) =>
    _pow(_clamp((q - a) / d), p);

/// The same, going a little too far and coming back.
double _pop(double q, double a, double d, [double over = 1.7]) {
  if (q <= a) return 0;
  final x = _clamp((q - a) / d) - 1;
  return 1 + (over + 1) * x * x * x + over * x * x;
}

/// A number that passes through a list of (time, value), easing between them.
double _track(double q, List<(double, double)> at) {
  if (q <= at.first.$1) return at.first.$2;
  for (var i = 1; i < at.length; i++) {
    if (q > at[i].$1) continue;
    final t = _clamp((q - at[i - 1].$1) / (at[i].$1 - at[i - 1].$1));
    return _mix(at[i - 1].$2, at[i].$2, t * t * (3 - 2 * t));
  }
  return at.last.$2;
}

/// Chance that is the same every time.
double _chance(num n) {
  final x = math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - x.floorToDouble();
}

/// Time between one letter and the next: [usual], or less when there are many,
/// so all have come after [most].
double _every(int count, double usual, double most) =>
    math.min(usual, most / math.max(1, count));
T _pick<T>(List<T> list, int i) => list[i % list.length];

/* ---------------------------------- text ---------------------------------- */

final _rightToLeft = RegExp(
  r'^[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]',
);
final _joining = RegExp(r'[\u0600-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]');
bool _fromRight(String text) => _rightToLeft.hasMatch(text);
bool _joins(String text) => text.contains(_joining);

/// The letters of a word. Arabic letters join, so there it is whole words.
List<String> _pieces(String text) => _joins(text)
    ? [
        for (final word in text.split(RegExp(r'\s+')))
          if (word.isNotEmpty) word,
      ]
    : text.characters.toList();

/// The two rows of balls: at the new line, or at the space nearest the middle.
(List<String>, List<String>) _rows(String text) {
  final clean = text.trim();
  var cut = clean.indexOf('\n');
  if (cut < 0) {
    final goal = clean.length * 0.45;
    for (var i = 0; i < clean.length; i++) {
      if (clean[i] == ' ' &&
          (cut < 0 || (i - goal).abs() < (cut - goal).abs())) {
        cut = i;
      }
    }
  }
  List<String> split(String t) => [
    for (final l in _pieces(t))
      if (l.trim().isNotEmpty) l,
  ];
  if (cut < 0) return ([], split(clean));
  return (split(clean.substring(0, cut)), split(clean.substring(cut + 1)));
}

/// How long each sign of a symbols scene is shown.
double _slot(KineticScene s) => s._list.isEmpty
    ? 1
    : (s._thing != null ? s._kind.end * 0.52 : s._kind.end) / s._list.length;

enum _Face {
  serifItalic,
  black,
  pixel,
  serif,
  slant,
  light,
  outline,
  sans,
  hand,
}

typedef _Letter = ({String t, double x, double w});

/// Written letters are kept, because the same few come back in every frame.
class _Letters {
  final _written = <Object, TextPainter>{};
  final _dotted = <Object, ({ui.Image picture, double base})>{};

  void forget() {
    for (final one in _written.values) {
      one.dispose();
    }
    for (final one in _dotted.values) {
      one.picture.dispose();
    }
    _written.clear();
    _dotted.clear();
  }

  TextPainter write(String text, TextStyle style) {
    if (_written.length > 1200) forget();
    return _written[(text, style)] ??= TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: _fromRight(text) ? TextDirection.rtl : TextDirection.ltr,
      maxLines: 1,
    )..layout();
  }

  /// Letters made of squares: written very small, then shown with hard edges.
  /// An outline keeps only the squares on the edge.
  ({ui.Image picture, double base}) dots(
    String text,
    TextStyle style,
    double size,
    bool outline,
  ) {
    final key = (text, style, outline);
    final known = _dotted[key];
    if (known != null) return known;
    final painter = write(text, style);
    final w = painter.width.ceil() + 6, h = (size * 1.5).ceil();
    final base = (size * 1.05).roundToDouble();
    final color = style.color!;

    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder)
      ..saveLayer(
        null,
        Paint()
          ..colorFilter = ColorFilter.matrix([
            0, 0, 0, 0, color.r * 255, //
            0, 0, 0, 0, color.g * 255, //
            0, 0, 0, 0, color.b * 255, //
            0, 0, 0, 255, -118 * 255, //
          ]),
      );
    painter.paint(
      canvas,
      Offset(
        (w - painter.width) / 2,
        base - painter.computeDistanceToActualBaseline(TextBaseline.alphabetic),
      ),
    );
    canvas.restore();
    var drawing = recorder.endRecording();
    var picture = drawing.toImageSync(w, h);
    drawing.dispose();

    if (outline) {
      final whole = picture;
      final again = ui.PictureRecorder();
      final keep = Paint()..blendMode = BlendMode.dstIn;
      Canvas(again)
        ..drawImage(whole, Offset.zero, Paint())
        ..saveLayer(null, Paint()..blendMode = BlendMode.dstOut)
        ..drawImage(whole, Offset.zero, Paint())
        ..drawImage(whole, const Offset(1, 0), keep)
        ..drawImage(whole, const Offset(-1, 0), keep)
        ..drawImage(whole, const Offset(0, 1), keep)
        ..drawImage(whole, const Offset(0, -1), keep)
        ..restore();
      drawing = again.endRecording();
      picture = drawing.toImageSync(w, h);
      drawing.dispose();
      whole.dispose();
    }
    return _dotted[key] = (picture: picture, base: base);
  }
}

/* --------------------------------- drawing -------------------------------- */

/// Draws the scenes. All sizes are for a frame of 680 by 644, scaled to fit.
class _Kit {
  _Kit(
    this.canvas,
    Size size,
    this.look,
    this.style,
    this.letters,
    this.photos,
    this.sprite,
  ) : unit = math.min(size.width / 680, size.height / 644) {
    hw = size.width / 2 / unit;
    hh = size.height / 2 / unit;
  }
  final Canvas canvas;
  final KineticType look;
  final TextStyle style;
  final _Letters letters;
  final List<ui.Image?> photos;
  final ui.Image? Function(KineticObject) sprite;
  final double unit;
  late final double hw, hh;

  void skewed(double a, double b, double c, double d, double e, double f) =>
      canvas.transform(
        (Matrix4.identity()
              ..setEntry(0, 0, a)
              ..setEntry(1, 0, b)
              ..setEntry(0, 1, c)
              ..setEntry(1, 1, d)
              ..setEntry(0, 3, e)
              ..setEntry(1, 3, f))
            .storage,
      );

  /// Runs [draw] with the canvas moved, turned and resized.
  void at(
    double x,
    double y,
    VoidCallback draw, {
    double rot = 0,
    double sx = 1,
    double? sy,
    double skew = 0,
  }) {
    final tall = sy ?? sx;
    if (sx.abs() < 0.002 || tall.abs() < 0.002) return;
    canvas
      ..save()
      ..translate(x, y);
    if (rot != 0) canvas.rotate(rot);
    if (skew != 0) skewed(1, 0, skew, 1, 0, 0);
    if (sx != 1 || tall != 1) canvas.scale(sx, tall);
    draw();
    canvas.restore();
  }

  TextStyle family(_Face face, double size, Color color) => style.copyWith(
    color: color,
    fontSize: size,
    height: 1,
    letterSpacing: 0,
    fontFamily: switch (face) {
      _Face.serif || _Face.serifItalic => look.serif,
      _Face.hand => look.hand,
      _ => null,
    },
    fontFamilyFallback: switch (face) {
      _Face.serif ||
      _Face.serifItalic => const ['Times', 'Noto Serif', 'serif'],
      _Face.hand => const ['Farah', 'Dancing Script', 'cursive'],
      _ => null,
    },
    fontStyle: face == _Face.serifItalic ? FontStyle.italic : FontStyle.normal,
    fontWeight: switch (face) {
      _Face.light => FontWeight.w400,
      _Face.black || _Face.slant || _Face.outline => FontWeight.w900,
      _ => FontWeight.w700,
    },
  );

  /// Width of the words at a size of 1.
  double wide(String text, [_Face face = _Face.sans]) =>
      letters.write(text, family(face, 100, look.ink)).width / 100;

  /// Where each letter goes: its middle, from the middle of the word. Reads from
  /// the right when the words do.
  ({List<_Letter> letters, double width}) row(
    String text,
    double size, {
    _Face face = _Face.sans,
    double gap = 0,
    _Face Function(int)? faces,
  }) {
    final list = _pieces(text);
    final space = _joins(text) ? 0.25 : gap;
    final w = [
      for (final (i, t) in list.indexed)
        wide(t, faces == null ? face : faces(i)) * size,
    ];
    final width =
        w.fold(0.0, (a, b) => a + b) +
        math.max(0, list.length - 1) * space * size;
    final back = _fromRight(text) ? -1 : 1;
    var x = -width / 2;
    final placed = <_Letter>[];
    for (final (i, t) in list.indexed) {
      placed.add((t: t, x: back * (x + w[i] / 2), w: w[i]));
      x += w[i] + space * size;
    }
    return (letters: placed, width: width);
  }

  /// The largest size, up to [size], at which the words are no wider than [max].
  double fit(
    String text,
    double size,
    double max, [
    _Face face = _Face.sans,
    double gap = 0,
  ]) {
    final width = row(text, size, face: face, gap: gap).width;
    return width > max ? size * max / width : size;
  }

  /// One piece of text, with its middle at [x] and standing on [y].
  void put(
    String text,
    double x,
    double y,
    double size, {
    _Face face = _Face.sans,
    Color? color,
    double rot = 0,
    double sx = 1,
    double? sy,
    double skew = 0,
  }) {
    if (text.isEmpty || size <= 0) return;
    final paint = color ?? look.ink;
    final mid = size * 0.3;
    at(
      x,
      y - mid,
      () {
        if (face == _Face.pixel || face == _Face.outline) {
          final outline = face == _Face.outline;
          final dots = outline ? 34.0 : 22.0;
          final made = letters.dots(
            text,
            family(face, dots, paint),
            dots,
            outline,
          );
          final k = size / dots;
          final w = made.picture.width, h = made.picture.height;
          canvas.drawImageRect(
            made.picture,
            Rect.fromLTWH(0, 0, w.toDouble(), h.toDouble()),
            Rect.fromLTWH(-w / 2 * k, mid - made.base * k, w * k, h * k),
            Paint()..filterQuality = FilterQuality.none,
          );
          return;
        }
        final painter = letters.write(text, family(face, 100, paint));
        canvas
          ..translate(0, mid)
          ..scale(size / 100);
        painter.paint(
          canvas,
          Offset(
            -painter.width / 2,
            -painter.computeDistanceToActualBaseline(TextBaseline.alphabetic),
          ),
        );
      },
      rot: rot,
      sx: sx,
      sy: sy,
      skew: skew + (face == _Face.slant ? -0.2 : 0),
    );
  }

  /// A whole word at once, letter by letter so they can stand close.
  void line(
    String text,
    double x,
    double y,
    double size, {
    _Face face = _Face.sans,
    double gap = -0.045,
    Color? color,
  }) {
    for (final l in row(text, size, face: face, gap: gap).letters) {
      put(l.t, x + l.x, y, size, face: face, color: color);
    }
  }

  /* -------------------------------- things -------------------------------- */

  static const _sheets = {
    KineticObject.can: (24, 6),
    KineticObject.lens: (1, 1),
    KineticObject.rook: (12, 4),
    KineticObject.pawn: (12, 4),
    KineticObject.lemon: (12, 4),
  };

  /// An object drawn in 3D beforehand, turned to [turn] (0 to 1). [size] is the
  /// side of its picture.
  void thing(
    KineticObject name,
    double x,
    double y,
    double size,
    double turn, {
    double rot = 0,
    double sx = 1,
    double sy = 1,
  }) {
    final sheet = _sheets[name];
    if (sheet == null) return key(x, y, size, _mix(-40, 40, turn), rot: rot);
    final (count, across) = sheet;
    at(
      x,
      y,
      () => frames(name, _clamp(turn) * (count - 1), count, across, size),
      rot: rot + (name == KineticObject.lens ? 0.6 : 0),
      sx: sx,
      sy: sy,
    );
  }

  /// Between two frames, both are drawn, so slow turns stay smooth.
  void frames(
    KineticObject name,
    double at,
    int count,
    int across,
    double size,
  ) {
    final sheet = sprite(name);
    if (sheet == null) return;
    final cell = sheet.width / across;
    final to = Rect.fromCenter(center: Offset.zero, width: size, height: size);
    void one(int i, double alpha) => canvas.drawImageRect(
      sheet,
      Rect.fromLTWH((i % across) * cell, (i ~/ across) * cell, cell, cell),
      to,
      Paint()
        ..color = Color.fromRGBO(0, 0, 0, alpha)
        ..filterQuality = FilterQuality.medium,
    );
    final first = at.floor();
    one(math.min(count - 1, first), 1);
    final rest = at - first;
    if (rest > 0.02 && first + 1 < count) one(first + 1, rest);
  }

  /// A keyboard key, [yaw] degrees round, with words or a picture on top.
  void key(
    double x,
    double y,
    double size,
    double yaw, {
    double rot = 0,
    String label = '',
    ui.Image? photo,
  }) {
    // It has four sides alike, so a quarter turn looks the same.
    final quarter = yaw - 90 * (yaw / 90).round();
    at(x, y, () {
      frames(KineticObject.key, (quarter + 47) / 94 * 47, 48, 8, size);
      final a = yaw * math.pi / 180;
      const tip = 52 * math.pi / 180;
      final k = size / 3;
      canvas.save();
      skewed(
        math.cos(a) * k,
        -math.sin(tip) * math.sin(a) * k,
        math.sin(a) * k,
        math.sin(tip) * math.cos(a) * k,
        0,
        -math.cos(tip) * 0.56 * k,
      );
      canvas.translate(0, -0.07);
      if (photo != null) {
        const top = Rect.fromLTWH(-0.46, -0.46, 0.92, 0.92);
        canvas.clipRRect(
          RRect.fromRectAndRadius(top, const Radius.circular(0.17)),
        );
        cover(photo, top, look.focus);
      } else if (label.isNotEmpty) {
        final lines = label.split('\n');
        canvas.scale(0.01);
        var size = math.min(62.0, 78 / lines.length);
        for (final l in lines) {
          size = math.min(
            size,
            84 / math.max(0.1, row(l, 1, gap: -0.045).width),
          );
        }
        for (final (i, l) in lines.indexed) {
          line(
            l,
            0,
            (i - (lines.length - 1) / 2) * size * 0.95 + size * 0.34,
            size,
            color: const Color(0xFF111111),
          );
        }
      }
      canvas.restore();
    }, rot: rot);
  }

  void cover(ui.Image picture, Rect to, (double, double, double) view) {
    final (cx, cy, zoom) = view;
    final pw = picture.width, ph = picture.height;
    final k = math.min(pw / to.width, ph / to.height) / zoom;
    final sw = to.width * k, sh = to.height * k;
    canvas.drawImageRect(
      picture,
      Rect.fromLTWH(
        _clamp(cx * pw - sw / 2, 0, pw - sw),
        _clamp(cy * ph - sh / 2, 0, ph - sh),
        sw,
        sh,
      ),
      to,
      Paint()..filterQuality = FilterQuality.medium,
    );
  }

  /// A colour's dark, light, middle and very pale tones.
  static List<Color> tones(Color color, double shade) {
    final dim = 1 - (shade * 20).round() / 20 * 0.22;
    Color to(double target, double t) => Color.from(
      alpha: 1,
      red: _mix(color.r * dim, target, t),
      green: _mix(color.g * dim, target, t),
      blue: _mix(color.b * dim, target, t),
    );
    return [to(0, 0.26), to(1, 0.1), to(0, 0.04), to(1, 0.58)];
  }

  void folder(
    double x,
    double y,
    double w, {
    double sx = 1,
    double sy = 1,
    double lean = 0,
    double shade = 0,
  }) {
    at(
      x,
      y,
      () {
        if (lean != 0) skewed(1, lean, 0, 1, 0, 0);
        final h = w * 0.83;
        final round = Radius.circular(w * 0.045);
        final [dark, light, middle, _] = tones(look.folder, shade);
        final back = Paint()..color = dark;
        canvas
          ..drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromLTWH(-w / 2, -h / 2, w * 0.4, h * 0.4),
              round,
            ),
            back,
          )
          ..drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromLTWH(-w / 2, -h / 2 + h * 0.09, w, h * 0.5),
              round,
            ),
            back,
          )
          ..drawPath(
            Path()
              ..moveTo(-w * 0.12, -h / 2 + h * 0.004)
              ..quadraticBezierTo(
                -w * 0.07,
                -h / 2,
                -w * 0.02,
                -h / 2 + h * 0.092,
              )
              ..lineTo(-w * 0.14, -h / 2 + h * 0.092),
            back,
          )
          ..drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromLTWH(-w / 2, -h * 0.31, w, h * 0.81),
              round,
            ),
            Paint()
              ..shader = ui.Gradient.linear(
                Offset(0, -h * 0.3),
                Offset(0, h / 2),
                [light, middle],
              ),
          );
      },
      sx: sx,
      sy: sy,
    );
  }

  /// Where to look in a picture that is shown more than once, so it is not the
  /// same view each time.
  (double, double, double) view(int i) {
    final (x, y, zoom) = look.focus;
    return switch (i % 4) {
      0 => (0.5, 0.5, 1),
      1 => (x, y, zoom),
      2 => (x + 0.05, y + 0.1, _mix(1, zoom, 0.4)),
      _ => (x - 0.04, y + 0.05, _mix(1, zoom, 0.7)),
    };
  }

  void photo(int i, double x, double y, double side, int count, double s) {
    final picture = photos.isEmpty ? null : photos[i % photos.length];
    at(x, y, () {
      final e = side * 0.022;
      final frame = Rect.fromCenter(
        center: Offset.zero,
        width: side,
        height: side,
      );
      canvas.drawRect(frame, Paint()..color = const Color(0xFFFFFFFF));
      if (picture != null) {
        cover(picture, frame.deflate(e), view(i ~/ photos.length));
      } else {
        const plain = [0xFF2B2A2C, 0xFFC9C4C7, 0xFF8D888B, 0xFFE0A9B4];
        canvas.drawRect(
          frame.deflate(e),
          Paint()..color = Color(_pick(plain, i)),
        );
      }
      final r = side * 0.19;
      final c = Offset(side / 2 - r * 0.25, -side / 2 + r * 0.2);
      canvas.drawCircle(c, r, Paint()..color = const Color(0xFF1C1B1D));
      put(
        '$count',
        c.dx,
        c.dy + r * 0.33,
        r * 0.95,
        face: _Face.light,
        color: const Color(0xFFFFFFFF),
      );
    }, sx: s);
  }

  /// A selected word whose letters are still arriving. [q] counts from when it
  /// begins.
  void selection(String word, double x, double y, double size, double q) {
    if (q < 0) return;
    final near = _out(q, 0, 0.13, 3);
    final calm = 1 - _out(q, 0.03, 0.13, 3);
    final set = row(word, size, gap: -0.03);
    final width = set.width * _mix(2, 1, near);
    at(x, y, () {
      final alpha = _mix(0.35, 1, near);
      canvas.drawRect(
        Rect.fromLTWH(
          -width / 2 - size * 0.06,
          -size * 0.6,
          width + size * 0.12,
          size * 0.92,
        ),
        Paint()..color = tones(look.select, 0)[3].withValues(alpha: alpha),
      );
      final strong = Paint()..color = look.select.withValues(alpha: alpha);
      for (final side in [-1, 1]) {
        final bx = side * (width / 2 + size * 0.06);
        final end = side < 0 ? -size * 0.72 : size * 0.46;
        canvas
          ..drawRect(
            Rect.fromLTWH(
              bx - size * 0.017,
              math.min(-size * 0.6, end),
              size * 0.034,
              size * 1.1,
            ),
            strong,
          )
          ..drawCircle(Offset(bx, end), size * 0.115, strong);
      }
    });
    for (final (i, l) in set.letters.indexed) {
      if (q <= _chance(i + 3) * 0.05) continue;
      put(
        l.t,
        x + l.x * _mix(2.1, 1, near),
        y + size * 0.14 + (i.isOdd ? -1 : 1) * calm * size * 0.32,
        size,
      );
    }
  }

  /// Rings of text, from the inside out. [turn] says how far each ring has gone.
  void rings(
    String text,
    double first,
    double size,
    double Function(int) turn,
    double zoom,
  ) {
    final reach = math.sqrt(hw * hw + hh * hh) / zoom;
    final list = [for (final t in _pieces(text)) t == ' ' ? '' : t];
    final space = _joins(text) ? 0.25 : -0.06;
    final w = [
      for (final t in list) t.isEmpty ? 0.2 : wide(t, _Face.black) + space,
    ];
    final once = w.fold(0.26, (a, b) => a + b);
    final back = _fromRight(text) ? -1 : 1;
    var r = first;
    for (var ring = 0; r - size < reach && ring < 14; ring++) {
      // The words go round a whole number of times, and the letters are sized to
      // fill the ring.
      final times = math.max(1, (_tau * r / (once * size)).round());
      final px = math.min(size * 1.25, _tau * r / (times * once));
      final per = _tau / (times * once);
      var a = turn(ring);
      for (var n = 0; n < times; n++) {
        for (var i = 0; i < list.length; i++) {
          a += back * w[i] * per / 2;
          if (list[i].isNotEmpty) {
            canvas
              ..save()
              ..rotate(a);
            put(list[i], 0, -r, px, face: _Face.black);
            canvas.restore();
          }
          a += back * w[i] * per / 2;
        }
        a += back * 0.26 * per;
      }
      r += px * 0.55 + size * 0.36;
    }
  }

  void disc(double r, Color color) =>
      canvas.drawCircle(Offset.zero, r, Paint()..color = color);

  /// Shows only what lies in a box that may grow to either side.
  void wipe(double x, double y, double w, double h, VoidCallback draw) {
    if (w.abs() < 0.5) return;
    canvas
      ..save()
      ..clipRect(Rect.fromLTWH(math.min(x, x + w), y, w.abs(), h));
    draw();
    canvas.restore();
  }

  void tag(String text, double x, double y, double s) => at(x, y, () {
    const size = 25.0;
    final width =
        (_joins(text) ? wide(text) * size : row(text, size, gap: -0.02).width) +
        50;
    const dark = Color.fromRGBO(40, 38, 41, 0.95);
    canvas.drawPath(
      Path()
        ..addRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(-width / 2, -30, width, 60),
            const Radius.circular(6),
          ),
        )
        ..moveTo(-8, -29.5)
        ..lineTo(0, -38)
        ..lineTo(8, -29.5),
      Paint()..color = dark,
    );
    const white = Color(0xFFFFFFFF);
    if (_joins(text)) {
      put(text, 0, 9, size, face: _Face.light, color: white);
    } else {
      line(text, 0, 8, size, gap: -0.02, color: white);
    }
  }, sx: s);

  /* -------------------------------- scenes -------------------------------- */

  /// Draws one moment of one scene: [q] is seconds into it, at its usual length.
  void draw(KineticScene s, double q, double end) => switch (s._kind) {
    _Kind.object => _object(q, s._a, s._thing ?? KineticObject.can, s._b),
    _Kind.desktop => _desktop(q, s._a, end),
    _Kind.typing => _typing(q, s._a, end),
    _Kind.stack => _stack(q, s._a, s._b, end),
    _Kind.balls => _balls(q, s._a, s._b, end),
    _Kind.rings => _rings(q, s._a, s._b, end),
    _Kind.assemble => _assemble(q, s._a, s._b, s._c, end),
    _Kind.build => _build(q, s._a, s._thing ?? KineticObject.rook, s._b),
    _Kind.smear => _smear(q, s._a, s._b, end),
    _Kind.symbols => _symbols(q, s),
    _Kind.script => _script(q, s._list, s._a),
    _Kind.orbit => _orbit(q, s._a, end),
    _Kind.blocks => _blocks(q, s._a, end),
    _Kind.keys => _keys(q, s._a, s._b, end),
    _Kind.huge => _huge(q, s._a, end),
    _Kind.tags => _tags(q, s._a, s._b, s._list, end),
    _Kind.title => _title(q, s._a, s._b),
    _Kind.lines => _lines(q, s._list),
    _Kind.credit => _credit(q, s._list, end),
  };

  void _object(double q, String before, KineticObject object, String after) {
    const size = 390.0, gap = 46.0, wo = 218.0;
    const face = _Face.serifItalic;
    final wb = before.isEmpty ? 0.0 : wide(before, face) * size;
    final last = row(after, size, face: face, gap: -0.02);
    final wa = after.isEmpty ? 0.0 : last.width;
    // First two stand in the middle, then the last word pushes in and it all
    // steps back.
    final g = after.isEmpty ? 0.0 : _out(q, 0.55, 0.1);
    final pair = wb + wo + gap, total = pair + wa + gap;
    final small = math.min(0.68, 600 / total);
    final zoom = _track(q, [
      (0, 1),
      (0.55, 1),
      (0.61, small * 1.02),
      (0.79, small * 0.94),
      (0.94, small * 0.62),
    ]);
    final back = _fromRight(before + after) ? -1 : 1;
    final bx =
        back *
        _mix(
          before.isEmpty
              ? 0
              : _mix(40, -pair / 2 + wb / 2, _out(q, 0.13, 0.13)),
          -total / 2 + wb / 2,
          g,
        );
    final ox =
        back * _mix(pair / 2 - wo / 2, -total / 2 + wb + gap + wo / 2, g);
    at(0, 0, () {
      put(
        before,
        bx,
        125,
        size,
        face: face,
        skew: _track(q, const [
          (0, 0.62),
          (0.05, 0.62),
          (0.12, -0.04),
          (0.2, 0.2),
          (0.3, 0.22),
          (0.42, 0),
        ]),
      );
      if (q > 0.15) {
        final come = _out(q, 0.15, 0.09, 2);
        thing(
          object,
          _mix(ox + back * 130, ox, come),
          _track(q, const [
            (0.15, 30),
            (0.24, -56),
            (0.33, -40),
            (0.42, 14),
            (0.6, 4),
          ]),
          _track(q, const [(0.22, 420), (0.34, 390), (0.42, 335), (0.56, 345)]),
          _track(q, const [
            (0.18, 0.3),
            (0.3, 0),
            (0.42, 0.45),
            (0.58, 0.85),
            (0.9, 1),
          ]),
          rot: _track(q, const [
            (0.15, -0.5),
            (0.24, -0.33),
            (0.32, 0),
            (0.4, 0.17),
            (0.58, 0.25),
            (0.7, 0.06),
          ]),
          sx: _mix(0.07, 1, come),
          sy: _mix(0.07, 1, come),
        );
      }
      if (q <= 0.55 || after.isEmpty) return;
      for (final (i, l) in last.letters.indexed) {
        final e = _pop(
          q,
          0.55 + i * _every(last.letters.length, 0.03, 0.12),
          0.13,
        );
        if (e <= 0) continue;
        put(
          l.t,
          back * (total / 2 - wa / 2 + (1 - e) * 170) + l.x,
          125 + (i.isOdd ? 1 : -1) * 16 * (1 - _out(q, 0.62, 0.2)),
          size,
          face: face,
          sx: _mix(0.5, 1, e),
        );
      }
    }, sx: zoom);
  }

  void _desktop(double q, String word, double end) {
    final zoom = _mix(1.55, 1, _out(q, 0, 0.17)) * _mix(1.02, 0.92, q / end);
    at(0, 0, () {
      final px = _clamp(hw / 450, 0.74, 1.5), py = _clamp(hh / 322, 0.8, 1.7);
      for (final (x, y, w, from) in const [
        (-53.0, -170.0, 134.0, 0.09),
        (185.0, -95.0, 76.0, 0.17),
        (-318.0, -14.0, 96.0, 0.07),
        (315.0, 31.0, 107.0, 0.0),
        (-124.0, 140.0, 101.0, 0.0),
      ]) {
        final s = from > 0 ? _pop(q, from, 0.11, 2.4) : 1.0;
        folder(x * px, y * py, w, sx: s, sy: s);
      }
      for (final (i, (x, y, w, a, b, from)) in const [
        (-236.0, -130.0, 88.0, 30.0, 64.0, 0.0),
        (261.0, -150.0, 108.0, 4.0, 9.0, 0.0),
        (-280.0, 150.0, 78.0, 16.0, 41.0, 0.02),
        (180.0, 150.0, 108.0, 35.0, 69.0, 0.0),
      ].indexed) {
        photo(
          i,
          x * px,
          y * py,
          w,
          _mix(a, b, _clamp(q / end)).round(),
          from > 0 ? _pop(q, from, 0.1) : 1,
        );
      }
      selection(word, 0, 0, fit(word, 74, 230), q);
    }, sx: zoom);
  }

  void _typing(double q, String text, double end) {
    final all = text.characters;
    final shown = text.isEmpty
        ? ''
        : all
              .take(
                (1 + (q / (end * 0.72) * all.length).floor()).clamp(
                  1,
                  all.length,
                ),
              )
              .toString();
    final size = fit(text, 46, 330);
    at(
      0,
      0,
      () {
        final joined = _joins(shown);
        final width = joined
            ? wide(shown) * size
            : row(shown, size, gap: -0.03).width;
        if (joined) {
          put(shown, 0, size * 0.32, size);
        } else {
          line(shown, 0, size * 0.32, size, gap: -0.03);
        }
        canvas.drawRect(
          Rect.fromLTWH(
            (_fromRight(text) ? -1 : 1) * (width / 2 + size * 0.09) -
                size * 0.03,
            -size * 0.52,
            size * 0.06,
            size * 1.04,
          ),
          Paint()..color = look.ink,
        );
      },
      sx: _track(q, [
        (0, 1.9),
        (0.12, 1.2),
        (0.26, 0.98),
        (0.36, 1.12),
        (end, 2.1),
      ]),
    );
  }

  void _stack(double q, String top, String bottom, double end) {
    const upper = [_Face.serif, _Face.serif, _Face.serifItalic, _Face.black];
    const lower = [_Face.serifItalic, _Face.pixel, _Face.serif, _Face.slant];
    final last = _pieces(bottom).length - 1;
    final apart = _every(_pieces(top).length + last + 1, 0.026, 0.24);
    at(0, 0, () {
      var n = 0;
      for (final (r, text) in [top, bottom].indexed) {
        _Face face(int i) => r == 0
            ? _pick(upper, i)
            : i == last && last > 1
            ? _Face.light
            : _pick(lower, i);
        const gap = -0.075;
        final size = math.min(
          196.0,
          196 *
              (r == 0 ? 430 : 470) /
              math.max(1, row(text, 196, gap: gap, faces: face).width),
        );
        for (final (i, l) in row(
          text,
          size,
          gap: gap,
          faces: face,
        ).letters.indexed) {
          final id = n++;
          final from = id * apart;
          if (q <= from) continue;
          final e = _pop(q, from, 0.12, 1.4);
          final raised = r == 1 && i == last && last > 1;
          final side = l.x < 0 ? -1 : 1;
          final quick = _out(q, from, 0.1);
          put(
            l.t,
            l.x + (raised ? 14 : 0) + side * (1 - e) * 210,
            (r == 0 ? 0 : 142) +
                (raised ? -32 : (_chance(id + 5) - 0.5) * 26) +
                (1 - e) * (r == 0 ? -40 : 40),
            size * (raised ? 1.12 : 1),
            face: face(i),
            rot: (_chance(id + 40) - 0.5) * 0.16 + (1 - e) * 0.5 * side,
            skew: (1 - quick) * -1.1 * side,
            sx: _mix(2.3, 1, quick) * (raised ? 1 : 0.94),
            sy: _mix(0.35, 1, _out(q, from, 0.12)),
          );
        }
      }
    }, sx: _track(q, [(0, 1), (end * 0.8, 1.05), (end, 1.2)]));
  }

  void _balls(double q, String text, String word, double end) {
    final (upper, lower) = _rows(text);
    final r = math.min(
      41.0,
      300 / math.max(math.max(upper.length + 1, lower.length), 1),
    );
    const floor = 34.0;
    final whirl = _into(q, end - 0.21, 0.21, 2.4);
    final zoom =
        _track(q, [(0, 1.16), (0.3, 1.04), (0.7, 0.84), (end - 0.2, 0.8)]) *
        (1 + whirl * 0.25);

    void place(String letter, int i, int n, bool up) {
      final id = i + (up ? 0 : 31);
      final middle = i - (n - 1) / 2;
      // Loose, floating.
      final lx = middle * r * 2.35 + (_chance(id + 1) - 0.5) * r * 1.2;
      final ly =
          (up ? -r * 2.2 : r * 1.5) +
          (_chance(id + 2) - 0.5) * r * 1.7 -
          math.sin(q * 5 + id) * 4;
      // Resting in the pile. The upper row lies in the dents of the lower one.
      var x = middle * r * 2 + (up && (n - lower.length).isEven ? r : 0);
      var y = up ? floor - r * 1.76 : floor;
      final from = 0.2 + _chance(id + 3) * 0.07 + (up ? 0.05 : 0);
      final fall = _clamp((q - from) / 0.13);
      final land = q - from - 0.13;
      y =
          _mix(ly, y, fall * fall) -
          (land > 0
              ? math.sin(land * 22).abs() * 20 * math.exp(-land * 15)
              : 0);
      var rot = _mix(
        (_chance(id + 4) - 0.5) * 1.2,
        (_chance(id + 6) - 0.5) * 0.7,
        fall,
      );
      x = _mix(lx, x, fall);
      // The last ball on top loses its balance and rolls away.
      final go = q - 0.5;
      if (up && i == n - 1 && n > 1 && go > 0) {
        final far = _mix(
          x,
          math.max(lower.length, n) * r + r * 2.6,
          _out(go, 0, 0.36, 2.2),
        );
        final edge = (lower.length - 1) * r;
        final over = _clamp((far - edge) / (r * 2));
        rot += (far - x) / r / 2;
        if (far > edge) {
          y = floor - r * 1.76 * math.sqrt(math.max(0, 1 - over * over));
        }
        x = far;
      }
      at(x, y, () {
        disc(r * 0.985, look.ink);
        put(
          letter,
          0,
          r * 0.31,
          math.min(r * 0.86, r * 1.5 / math.max(0.1, wide(letter))),
          color: look.bright,
        );
      }, rot: rot);
    }

    at(
      0,
      _mix(430, 0, _out(q, 0, 0.15, 3)),
      () {
        final px = _clamp(hw / 450, 0.72, 1.5);
        final py = _clamp(hh / 322, 0.85, 1.6);
        folder(322 * px, -178 * py, 170);
        final left = _pop(q, 0.42, 0.14), low = _pop(q, 0.08, 0.14);
        folder(-420 * px, 50 * py, 158, sx: left, sy: left);
        folder(-150 * px, 230 * py, 126, sx: low, sy: low);
        if (word.isNotEmpty) {
          selection(word, -290 * px, -146 * py, fit(word, 66, 190), q - 0.34);
          selection(word, 318 * px, 190 * py, fit(word, 48, 140), q - 0.54);
        }
        for (final (i, l) in lower.indexed) {
          place(l, i, lower.length, false);
        }
        for (final (i, l) in upper.indexed) {
          place(l, i, upper.length, true);
        }
      },
      sx: zoom,
      rot: -whirl * 2.1,
    );
  }

  void _rings(double q, String text, String label, double end) {
    final zoom = _track(q, [
      (0, 1.75),
      (0.16, 1.18),
      (0.32, 1.08),
      (end - 0.12, 0.96),
      (end, 0.74),
    ]);
    at(0, 0, () {
      final spin = -2.6 * (1 - _out(q, 0, 0.34, 3.4));
      rings(
        text,
        236,
        100,
        (n) =>
            spin * (1 + n * 0.22) +
            (n.isOdd ? 1 : -1) * (0.7 + n * 1.1 + q * (0.34 - n * 0.02)),
        zoom,
      );
      key(
        0,
        0,
        300 * _pop(q, 0.01, 0.16, 1.2),
        _track(q, [
          (0, -150),
          (0.14, -34),
          (0.34, -16),
          (end - 0.1, 6),
          (end, 18),
        ]),
        label: label,
        rot: _track(q, [(0, -0.6), (0.16, -0.12), (end, 0.02)]),
      );
    }, sx: zoom);
  }

  void _assemble(
    double q,
    String word,
    String badge,
    String stamp,
    double end,
  ) {
    const faces = [
      _Face.outline,
      _Face.sans,
      _Face.black,
      _Face.sans,
      _Face.serifItalic,
      _Face.slant,
      _Face.pixel,
      _Face.sans,
    ];
    _Face face(int i) => _pick(faces, i);
    final size = math.min(
      164.0,
      164 * 430 / math.max(1, row(word, 164, gap: -0.055, faces: face).width),
    );
    final set = row(word, size, gap: -0.055, faces: face);
    final width = set.width, n = set.letters.length;
    final wave = _pop(q, 0.41, 0.12, 2.2);
    final stretch = 1 + 0.1 * _pop(q, 0.66, 0.12, 2);
    at(-70 * _into(q, end - 0.08, 0.08, 2), 34, () {
      for (final (i, l) in set.letters.indexed) {
        // The second and the last come first, then the rest.
        final from = i == 1 || i == n - 1 ? 0.0 : 0.045 + (i * 7 % 5) * 0.022;
        if (q < from) continue;
        final e = _out(q, from, 0.11, 3);
        final big = i % 3 == 2 ? 2.4 : 1.25;
        final last = i == n - 1;
        put(
          l.t,
          l.x * stretch + (1 - e) * (i.isOdd ? -60 : 70),
          size * 0.34 +
              (1 - e) * 30 +
              _pick(const [14, -6, 30, 2, -26, 8], i) *
                  wave *
                  (n > 2 ? 1 : 0.4) *
                  (size / 150),
          size,
          face: face(i),
          rot:
              _pick(const [-0.3, 0.06, 0.24, -0.24, -0.2, 0.16], i) * wave +
              (1 - e) * (i.isOdd ? -0.5 : 0.4),
          sx: _mix(big, 1, e) * (last ? _mix(1.6, 1, e) : 1),
          sy: _mix(big * (last ? 0.4 : 1), 1, e),
          skew: last ? -1.7 * (1 - e) : 0,
        );
      }
      final side = _fromRight(word) ? -1 : 1;
      if (q > 0.12) {
        final e = _pop(q, 0.12, 0.14);
        // It swings around its glass, not its middle.
        at(
          side * (math.min(64, width * 0.2) - width / 2) * stretch,
          -size * 0.74 - (1 - e) * 60 - 14 * wave,
          () => thing(KineticObject.lens, 0, 210 * 0.222, 210, 0, rot: -0.6),
          rot:
              side *
              _track(q, [
                (0.12, 1.3),
                (0.2, 2.5),
                (0.26, 3.14),
                (0.33, 4),
                (0.43, 4.9),
                (0.64, 4.75),
                (0.74, 3.95),
                (end, 3.8),
              ]),
          sx: _mix(0.5, 1, e) * _track(q, const [(0.64, 1), (0.74, 0.8)]),
          sy: _mix(0.5, 1, e),
        );
      }
      if (badge.isNotEmpty && q > 0.42) {
        at(
          side * width * 0.03,
          -size * 0.62 - 120 * (stretch - 1),
          () {
            disc(48, look.ink);
            put(badge, 0, 19, fit(badge, 56, 66), color: look.paper);
          },
          sx: _pop(q, 0.42, 0.12, 2.6),
          rot: _into(q, end - 0.1, 0.1, 1.5) * 0.7,
        );
      }
      if (stamp.isNotEmpty && q > 0.66) {
        at(
          side * width * 0.24 * stretch,
          size * 0.56,
          () {
            disc(43, look.paper);
            canvas.drawCircle(
              Offset.zero,
              43,
              Paint()
                ..color = look.ink
                ..style = PaintingStyle.stroke
                ..strokeWidth = 5,
            );
            put(stamp, 0, 13, fit(stamp, 38, 62));
          },
          sx: _mix(1.9, 1, _out(q, 0.66, 0.08)),
          rot: _mix(-0.5, -0.04, _out(q, 0.66, 0.1)),
        );
      }
    }, sx: _track(q, [(0, 1.04), (0.4, 1), (0.7, 0.98), (end, 0.92)]));
  }

  void _build(double q, String start, KineticObject object, String word) {
    final longest = word.isEmpty ? start : word;
    final size = fit(longest, 126, 570, _Face.sans, -0.045);
    final y = size * 0.33;
    final back = _fromRight(longest) ? -1 : 1;
    if (q < 0.36 || word.isEmpty) {
      // The start of the word, then the braces open to its side.
      final open = _out(q, 0.2, 0.07, 3);
      final brace = wide('{') * size;
      final room = size * 0.62 * _pop(q, 0.2, 0.13, 1.2);
      final set = row(
        start,
        size,
        gap: _mix(0.02, -0.045, _out(q, 0.06, 0.16)),
      );
      final all = set.width + (size * 0.08 + brace * 2 + room) * open;
      final x = back * (-all / 2 + set.width / 2);
      for (final (i, l) in set.letters.indexed) {
        final from = i * 0.02;
        if (q < from) continue;
        final e = _pop(q, from, 0.09, 1.3);
        put(l.t, x + l.x, y + (1 - e) * 60, size, sx: _mix(1.35, 1, e));
      }
      if (q > 0.2) {
        final left =
            back * (-all / 2 + set.width + size * 0.08 * open + brace / 2);
        final right = left + back * (brace + room);
        put(back > 0 ? '{' : '}', left, y - size * 0.02, size);
        put(back > 0 ? '}' : '{', right, y - size * 0.02, size);
        thing(
          object,
          (left + right) / 2,
          -2,
          size * 1.18 * _pop(q, 0.21, 0.12, 1.6),
          _track(q, const [(0.2, 0), (0.36, 1)]),
          rot: _track(q, const [(0.2, -0.35), (0.28, 0.05), (0.36, 0.12)]),
        );
      }
      return;
    }
    // The rest arrives one letter at a time, each with a little room that closes
    // behind it.
    final typed = _pieces(word);
    final have = word.startsWith(start) ? _pieces(start).length : 0;
    final apart = _every(typed.length - have, 0.04, 0.2);
    final count = math.min(
      typed.length,
      have + 1 + ((q - 0.36) / apart).floor(),
    );
    final shown = typed.take(count).join(_joins(word) ? ' ' : '');
    final done = 0.36 + apart * (typed.length - have);
    final zoom = _track(q, [(done, 1), (done + 0.16, 0.97)]);
    for (final (i, l) in row(shown, size, gap: -0.045).letters.indexed) {
      final since = q - 0.36 - (i - have) * apart;
      final push = i >= have
          ? (1 - _out(since, 0, 0.06, 2)) * size * 0.24
          : 0.0;
      put(l.t, (l.x + back * push) * zoom, y, size * zoom);
    }
  }

  void _smear(double q, String word, String emoji, double end) {
    final leave = emoji.isEmpty ? end - 0.08 : 0.19;
    if (word.isNotEmpty && q < leave + 0.09) {
      const face = _Face.slant;
      final size = fit(word, 222, 590, face, -0.05);
      if (q > 0.115 && q < leave) {
        line(word, 0, size * 0.36, size, face: face, gap: -0.05);
      } else {
        final width =
            row(word, size, face: face, gap: -0.05).width + size * 0.5;
        final height = size * 1.1;
        const columns = 12, rows = 9;
        for (var r = 0; r < rows; r++) {
          for (var c = 0; c < columns; c++) {
            final order =
                (rows - r) / rows * 0.55 +
                c / columns * 0.3 +
                _chance(r * 13 + c) * 0.15;
            final come = _clamp(q / 0.09 * 1.7 - order * 1.2);
            final go = _clamp((q - leave) / 0.09 * 1.7 - (1.05 - order) * 1.2);
            if (come <= 0 || go >= 1) continue;
            final shift =
                (1 - _out(come, 0, 1, 2)) * (_chance(r * 7 + 3) * 130 + 20) -
                go * (_chance(r * 5 + 9) * 170 + 30);
            canvas
              ..save()
              ..clipRect(
                Rect.fromLTWH(
                  -width / 2 + c * width / columns + shift,
                  -height / 2 + r * height / rows,
                  width / columns + 0.6,
                  height / rows + 0.6,
                ),
              );
            line(word, shift, size * 0.36, size, face: face, gap: -0.05);
            canvas.restore();
          }
        }
      }
    }
    if (emoji.isNotEmpty && q > 0.21) {
      put(
        emoji,
        0,
        50,
        140 *
            _mix(0.55, 1, _pop(q, 0.21, 0.07, 2)) *
            _mix(1, 1.1, _clamp((q - 0.27) / 0.08)),
      );
    }
  }

  void _symbols(double q, KineticScene s) {
    final slot = _slot(s), count = s._list.length;
    final i = (q / slot).floor();
    if (i < count) {
      put(
        s._list[i],
        0,
        29,
        fit(s._list[i], 84, 420),
        color: i.isOdd ? look.bright : look.ink,
        sx: _mix(1.12, 1, _out(q - i * slot, 0, 0.05, 2)),
      );
      return;
    }
    final object = s._thing;
    if (object == null) return;
    final p = q - count * slot;
    final x = _mix(14, 84, _pop(p, 0, 0.09, 2));
    put('{', -x, 26, 84);
    put('}', x, 26, 84);
    thing(
      object,
      0,
      0,
      178 * _mix(0.15, 1, _pop(p, 0, 0.1, 1.6)),
      _track(p, const [(0, 0), (0.35, 1)]),
      rot: _track(p, const [(0, 0.9), (0.09, 0.22), (0.2, 0.05), (0.35, -0.1)]),
    );
  }

  void _script(double q, List<String> words, String label) {
    final one = words.isNotEmpty ? words[0] : '';
    final two = words.length > 1 ? words[1] : '';
    final three = words.length > 2 ? words[2] : '';
    final back = _fromRight(one) ? -1 : 1;
    const size = 148.0, gap = 14.0;
    final w1 = wide(one, _Face.black) * size;
    final w2 = wide(two, _Face.hand) * size * 1.08;
    final w3 = wide(three, _Face.black) * size;
    final room = label.isEmpty ? 0.0 : 126.0;
    final top = w1 + (two.isEmpty ? 0 : w2 + gap);
    final low = room + (three.isEmpty ? 0 : w3 + (room > 0 ? gap : 0));
    final pair = two.isEmpty ? 0.0 : _out(q, 0.27, 0.12);
    final both = low > 0 ? _out(q, 0.56, 0.12) : 0.0;
    final y1 = _mix(48, -26, both), y2 = y1 + 142;
    at(0, 0, () {
      // The first is poured in from the side.
      final pour = _mix(2.3, 1, _out(q, 0, 0.2, 3));
      final x1 = back * _mix(0, -top / 2 + w1 / 2, pair);
      wipe(
        x1 - back * w1 / 2,
        y1 - size * 1.1,
        w1 * pour * 1.15 * back * _out(q, 0, 0.16, 2),
        size * 1.7,
        () => put(
          one,
          x1 + back * w1 * (pour - 1) / 2,
          y1,
          size,
          face: _Face.black,
          sx: pour,
          sy: 1,
        ),
      );
      // The second is written.
      if (two.isNotEmpty && q > 0.27) {
        final x2 = back * (top / 2 - w2 / 2);
        wipe(
          x2 - back * w2 * 0.62,
          y1 - size * 1.3,
          back * w2 * 1.3 * _clamp((q - 0.27) / 0.22),
          size * 2.1,
          () => put(
            two,
            x2,
            y1 - 6,
            size * 1.08,
            face: _Face.hand,
            rot: -0.09 * back,
          ),
        );
      }
      if (label.isNotEmpty && q > 0.58) {
        key(
          back * (-low / 2 + room / 2),
          y2 - 48,
          200 * _pop(q, 0.58, 0.12, 1.6),
          _track(q, const [(0.58, 70), (0.7, 14), (0.94, 2)]),
          label: label,
          rot: _track(q, const [(0.58, 0.8), (0.7, 0.05), (0.94, 0.12)]),
        );
      }
      if (three.isNotEmpty && q > 0.66) {
        final e = _out(q, 0.66, 0.1, 3);
        put(
          three,
          back * (low / 2 - w3 / 2),
          y2 + (1 - e) * 60,
          size,
          face: _Face.black,
          sy: _mix(1.9, 1, e),
        );
      }
    }, sx: math.min(1, 540 / math.max(math.max(top, low), 1)));
  }

  void _orbit(double q, String text, double end) {
    final spread = _clamp(math.sqrt(hw * hw + hh * hh) / 500, 1, 1.5);
    final near = _track(q, [
      (0, 380),
      (0.07, 262),
      (0.2, 222),
      (end - 0.13, 178),
      (end, 88),
    ]);
    final far =
        _track(q, [
          (0, 1000),
          (0.07, 560),
          (0.2, 470),
          (end - 0.13, 400),
          (end, 200),
        ]) *
        spread;
    for (final (r, w, off) in [
      (
        far,
        _track(q, [(0, 330), (0.12, 232), (end - 0.13, 200), (end, 92)]),
        0.42,
      ),
      (
        near,
        _track(q, [(0, 150), (0.12, 96), (end - 0.13, 80), (end, 44)]),
        0.0,
      ),
    ]) {
      for (var i = 0; i < 6; i++) {
        final a = off + i / 6 * _tau + q * 0.72;
        final facing = math.sin(a + 0.6);
        folder(
          math.cos(a) * r,
          math.sin(a) * r * 0.86,
          w,
          lean: 0.075 * math.cos(a + 1) - 0.02,
          sx: 1 - 0.08 * facing.abs(),
          shade: _clamp(facing * 0.5 + 0.35) * 1.1,
        );
      }
    }
    at(
      0,
      0,
      () {
        final size = fit(text, 30, 250);
        final joined = _joins(text);
        final width = math.max(
          150.0,
          (joined ? wide(text) * size : row(text, size, gap: -0.03).width) + 84,
        );
        final back = _fromRight(text) ? -1 : 1;
        final grey = Paint()..color = const Color(0xFFD8D4D3);
        canvas
          ..drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromCenter(center: Offset.zero, width: width, height: 58),
              const Radius.circular(29),
            ),
            grey,
          )
          ..drawPath(
            Path()
              ..moveTo(back * (-width / 2 + 2), -4)
              ..quadraticBezierTo(
                back * (-width / 2 + 2),
                24,
                back * (-width / 2 - 13),
                31,
              )
              ..quadraticBezierTo(
                back * (-width / 2 + 12),
                34,
                back * (-width / 2 + 30),
                24,
              ),
            grey,
          );
        if (joined) {
          put(text, 0, size * 0.33, size);
        } else {
          line(text, 0, size * 0.33, size, gap: -0.03);
        }
      },
      sx: _track(q, [(0, 1.35), (0.08, 1.04), (end - 0.12, 0.86), (end, 0.66)]),
    );
  }

  void _blocks(double q, String text, double end) {
    final list = _pieces(text).take(4).toList();
    if (list.isEmpty || q > end - 0.045) return;
    final spread =
        _out(q, 0.02, 0.17, 3) * (1 - _into(q, end - 0.17, 0.13, 1.6));
    final size = 172 * _mix(0.96, 1, _out(q, 0, 0.1));
    final turn = _track(q, [
      (0, -0.5),
      (0.16, -0.12),
      (end - 0.12, 0.42),
      (end, 0.6),
    ]);
    at(
      _track(q, [(0, 40), (0.16, 24), (end - 0.12, -30), (end, 0)]),
      _track(q, [(0, 0), (end, 14)]),
      () {
        for (var echo = 6; echo >= 0; echo--) {
          for (final (i, t) in list.indexed) {
            final a = -math.pi * 0.75 + i / list.length * _tau + turn;
            final reach = 122 * (1 + echo * 0.86 * spread);
            final s = size * (1 + echo * 0.46 * spread);
            final x = math.cos(a) * reach, y = math.sin(a) * reach;
            final dark = i.isEven;
            canvas.drawRect(
              Rect.fromCenter(center: Offset(x, y), width: s, height: s),
              Paint()
                ..color = dark
                    ? look.ink
                    : i % 4 == 1
                    ? look.paper
                    : look.bright,
            );
            // Every letter fills its tile, whatever its shape.
            final h = s * 0.92;
            put(
              t,
              x,
              y + h * 0.355,
              h,
              face: _Face.black,
              color: dark ? look.bright : look.ink,
              sx: math.min(
                1.5,
                s * 0.8 / (math.max(0.2, wide(t, _Face.black)) * h),
              ),
              sy: 1,
            );
          }
        }
      },
      sx: _track(q, [(end - 0.14, 1), (end - 0.045, 0.42)]),
    );
  }

  void _keys(double q, String text, String word, double end) {
    if (q < 0.25 || word.isEmpty) {
      final list = _pieces(text);
      final step = math.min(118.0, 560 / math.max(1, list.length));
      final back = _fromRight(text) ? -1 : 1;
      for (final (i, t) in list.indexed) {
        final from = i * _every(list.length, 0.045, 0.1);
        if (q < from) continue;
        final e = _pop(q, from, 0.11);
        final way = i.isOdd ? 1.0 : -1.0;
        key(
          back * (i - (list.length - 1) / 2) * step,
          (i.isOdd ? 22 : -20) + (1 - e) * 46,
          step * 1.62 * _mix(0.5, 1, e),
          _track(q, [
            (0, way * 80),
            (0.12, i.isOdd ? -26 : 20),
            (0.25, i.isOdd ? -14 : 8),
          ]),
          label: t,
          rot: (i.isOdd ? 0.2 : -0.16) + (1 - e) * way * 1.2,
        );
      }
      return;
    }
    final p = q - 0.25;
    const face = _Face.black;
    final size = fit(word, 80, 460, face, -0.05);
    final e = _track(p, [
      (0, 1.2),
      (0.06, 1),
      (end - 0.32, 1),
      (end - 0.25, 1.14),
    ]);
    for (final (i, l) in row(
      word,
      size,
      face: face,
      gap: -0.05,
    ).letters.indexed) {
      final wave = math.sin(p * 13 - i * 0.55);
      put(
        l.t,
        l.x * e,
        size * 0.33 - wave.abs() * 15 * math.exp(-p * 5),
        size * e,
        face: face,
        rot: wave * 0.05 * math.exp(-p * 6),
      );
    }
  }

  void _huge(double q, String word, double end) {
    if (q > end - 0.045) return;
    final list = _pieces(word);
    final n = list.length;
    final broad = _clamp(hw / 440, 0.62, 1.5);
    final most =
        math.min(470.0, 470 * 3.6 / math.max(1, n)) *
        math.min(1.15, math.max(broad, 0.72));
    const four = [
      (-306.0, -96.0, 0.3, 0.78),
      (-128.0, 96.0, 0.12, 0.19),
      (128.0, -112.0, -0.32, -0.46),
      (306.0, 100.0, 0.5, 0.62),
    ];
    final back = _fromRight(word) ? -1 : 1;
    at(
      0,
      0,
      () {
        for (final (i, t) in list.indexed) {
          final (x, y, a, b) = n == 4
              ? four[i]
              : (
                  (i - (n - 1) / 2) * (n < 4 ? 600 / n : 640 / (n - 1)),
                  n < 2 ? 0.0 : (i.isOdd ? 1 : -1) * (n > 5 ? 46.0 : 98.0),
                  0.0,
                  (_chance(i + 2) - 0.5) * 1.1 * (_joins(word) ? 0.3 : 1),
                );
          final w = wide(t, _Face.black);
          final size = [
            most,
            most / math.max(1, w * 0.8),
            if (n != 4) 900 / n * broad / math.max(0.5, w),
          ].reduce(math.min);
          put(
            t,
            back * x * broad,
            y + size * 0.3,
            size,
            face: _Face.black,
            rot: _mix(a, b, _out(q, 0, 0.35, 3)),
          );
        }
      },
      sx:
          _mix(0.5, 1, _out(q, 0, 0.12, 3)) *
          _mix(1, 1.07, q / end) *
          (1 + _into(q, end - 0.13, 0.1) * 0.5),
    );
  }

  void _tags(
    double q,
    String before,
    String word,
    List<String> tags,
    double end,
  ) {
    const size = 80.0;
    final wb = wide(before, _Face.serifItalic) * size * 1.12;
    final set = row(
      word,
      size,
      gap: _track(q, const [
        (0.2, -0.05),
        (0.33, 0.07),
        (0.46, -0.01),
        (0.56, 0.05),
        (0.68, -0.03),
      ]),
    );
    final width = set.width;
    final back = _fromRight(before + word) ? -1 : 1;
    final all =
        wb +
        width +
        _track(q, const [(0.2, 80), (0.33, 30), (0.46, 12), (0.6, 24)]);
    final come = _out(q, 0.21, 0.12, 3);
    at(
      0,
      0,
      () {
        put(
          before,
          back * _mix(0, -all / 2 + wb / 2, come),
          30,
          size * 1.12,
          face: _Face.serifItalic,
          sx: q < 0.21 ? 1 + 0.03 * math.sin(q * 30) : 1,
        );
        final wx = back * (all / 2 - width / 2);
        if (q > 0.21) {
          for (final l in set.letters) {
            put(l.t, wx + l.x + back * (1 - come) * 190, 28, size);
          }
        }
        const places = [
          (31.0, -53.0),
          (58.0, 44.0),
          (-94.0, 62.0),
          (-73.0, -44.0),
          (82.0, 0.0),
          (-128.0, 2.0),
          (-26.0, 2.0),
          (-24.0, 76.0),
        ];
        final spread = _clamp(width / 290, 0.8, 1.5);
        for (final (i, text) in tags.indexed) {
          final from = 0.37 + i * _every(tags.length, 0.048, 0.38);
          if (q < from) continue;
          final (x, y) = _pick(places, i);
          final again = i >= places.length;
          tag(
            text,
            wx + x * spread + (again ? (_chance(i) - 0.5) * 120 : 0),
            y + (again ? (_chance(i + 9) - 0.5) * 90 : 0),
            0.95 * _pop(q, from, 0.09, 1.9),
          );
        }
      },
      sx:
          math.min(1, 520 / all) *
          _track(q, [
            (0, 0.9),
            (0.3, 0.98),
            (0.62, 0.98),
            (0.86, 1.3),
            (1.02, 1.27),
            (end, 0.86),
          ]),
    );
  }

  void _title(double q, String title, String under) {
    final n = _pieces(title).length;
    // The first eight typefaces; the handwriting is left out.
    _Face face(int i) => q > 0.34 + i / math.max(1, n) * 0.03
        ? _Face.black
        : _Face.values[(_chance((q / 0.075 + i * 0.37).floor() * 17 + i * 5) *
                  8)
              .floor()];
    final size = fit(title, 84, 520, _Face.black, -0.055);
    for (final (i, l) in row(
      title,
      size,
      gap: -0.055,
      faces: face,
    ).letters.indexed) {
      put(l.t, l.x, 12, size, face: face(i));
    }
    if (under.isEmpty) return;
    final width = row(title, size, face: _Face.black, gap: -0.055).width;
    final small = _clamp(
      width * 0.97 / math.max(0.1, row(under, 1, gap: -0.03).width),
      11,
      24,
    );
    if (_joins(under)) {
      put(under, 0, 12 + small * 1.45, small);
    } else {
      line(under, 0, 12 + small * 1.2, small, gap: -0.03);
    }
  }

  void _lines(double q, List<String> list) {
    var size = 20.0;
    for (final l in list) {
      size = math.min(size, fit(l, 20, 600, _Face.sans, -0.03));
    }
    for (final (i, l) in list.indexed) {
      if (q < i * 0.035) return;
      final joined = _joins(l);
      final y =
          (i - (list.length - 1) / 2) * size * (joined ? 1.5 : 1.02) +
          size * 0.33;
      if (joined) {
        put(l, 0, y, size);
      } else {
        line(l, 0, y, size, gap: -0.03);
      }
    }
  }

  void _credit(double q, List<String> list, double end) {
    key(
      0,
      -34,
      270 * _mix(0.6, 1, _pop(q, 0, 0.16, 1.5)),
      _track(q, [
        (0, -70),
        (0.16, -8),
        (end * 0.45, 12),
        (end * 0.6, 24),
        (end, 34),
      ]),
      photo: photos.isEmpty ? null : photos.first,
      rot: _mix(-0.4, 0, _out(q, 0, 0.2)),
    );
    if (list.isEmpty) return;
    final i = math.min(list.length - 1, (q / end * list.length).floor());
    final text = list[i];
    if (text.isEmpty) return;
    final size = fit(text, 22, 560, _Face.sans, -0.03);
    final s = _mix(1.08, 1, _out(q - i * end / list.length, 0, 0.06));
    if (_joins(text)) {
      put(text, 0, 112, size, sx: s);
    } else {
      at(0, 106, () => line(text, 0, 7, size, gap: -0.03), sx: s);
    }
  }
}

/* ---------------------------------- sound --------------------------------- */

/// The sound of a film, as a WAV file: 16 bits, two channels, 44100 a second.
/// There are no recordings in it: every click, pop and whoosh is worked out
/// sample by sample, so there is nothing to load and nothing to license.
Uint8List kineticSound({
  List<KineticScene> scenes = kineticScenes,
  double bpm = 128,
  double beat = 0.55,
  double volume = 0.8,
}) {
  final (placed, duration) = _place(scenes, bpm);
  return _mixDown(
    _cues(placed, math.max(20.0, bpm), beat),
    duration,
    volume.clamp(0.0, 1.0),
  );
}

Uint8List _soundOf((List<KineticScene>, double, double, double) of) =>
    kineticSound(scenes: of.$1, bpm: of.$2, beat: of.$3, volume: of.$4);

enum _Sound {
  // How long each rings, in seconds.
  type(0.06),
  click(0.07),
  pop(0.11),
  drop(0.14),
  clack(0.07),
  tin(0.7),
  whoosh(0.42),
  key(0.13),
  stamp(0.22),
  boom(0.95),
  glass(0.8),
  glitch(0.13),
  scribble(0.24),
  blip(0.1),
  chime(1.6),
  kick(0.24),
  hat(0.05),
  clap(0.16),
  bass(0.24);

  const _Sound(this.length);
  final double length;
}

/// Seconds into the scene, the sound, how loud, from -1 (left) to 1 (right), and
/// how high.
typedef _Hit = (double, _Sound, double, double, double);
_Hit _hit(
  double at,
  _Sound sound, [
  double gain = 1,
  double pan = 0,
  double pitch = 1,
]) => (at, sound, gain, pan, pitch);

/// What is heard in each scene.
List<_Hit> _hits(KineticScene s) {
  final end = s._kind.end;
  switch (s._kind) {
    case _Kind.object:
      return [
        _hit(0, _Sound.drop, 0.8, -0.1),
        _hit(0.15, _Sound.whoosh, 0.45, 0.4, 1.5),
        _hit(
          0.23,
          s._thing == KineticObject.can ? _Sound.tin : _Sound.key,
          0.75,
          0.3,
        ),
        if (s._b.isNotEmpty) ...[
          _hit(0.55, _Sound.stamp, 0.7, 0.2, 1.3),
          _hit(0.58, _Sound.pop, 0.5, 0.4),
        ],
      ];
    case _Kind.desktop:
      return [
        _hit(0, _Sound.click),
        _hit(0, _Sound.whoosh, 0.4, 0, 1.2),
        _hit(0.07, _Sound.pop, 0.55, -0.6),
        _hit(0.09, _Sound.pop, 0.55, -0.1, 1.18),
        _hit(0.17, _Sound.pop, 0.55, 0.5, 1.36),
        // The counters on the photos.
        for (var i = 0; i < 9; i++)
          _hit(
            0.12 + i * ((end - 0.14) / 9),
            _Sound.hat,
            0.16,
            i.isOdd ? 0.5 : -0.5,
            1.6,
          ),
      ];
    case _Kind.typing:
      final all = s._a.characters;
      return [
        for (final (i, l) in all.indexed)
          if (l != ' ')
            _hit(
              i * end * 0.72 / all.length,
              _Sound.type,
              0.9,
              0,
              0.92 + (i % 3) * 0.08,
            ),
      ];
    case _Kind.stack:
      final all = [..._pieces(s._a), ..._pieces(s._b)];
      return [
        for (var i = 0; i < all.length; i++)
          _hit(
            i * _every(all.length, 0.026, 0.24) + 0.02,
            i % 3 == 1 ? _Sound.clack : _Sound.pop,
            0.55,
            i.isOdd ? 0.35 : -0.35,
            0.8 + i * 0.12,
          ),
      ];
    case _Kind.balls:
      final all = _pieces(s._a).where((l) => l.trim().isNotEmpty).length;
      return [
        _hit(0, _Sound.whoosh, 0.7),
        for (var i = 0; i < all; i++)
          _hit(
            0.33 + (i * 7 % 11) * 0.011,
            _Sound.clack,
            0.5,
            (i % 5 - 2) * 0.25,
            0.8 + (i * 5 % 7) * 0.07,
          ),
        if (s._b.isNotEmpty) ...[
          _hit(0.36, _Sound.click, 0.7, -0.6),
          _hit(0.56, _Sound.click, 0.6, 0.6, 1.2),
        ],
        _hit(0.62, _Sound.clack, 0.35, 0.5, 0.7),
        _hit(end - 0.24, _Sound.whoosh, 0.9, 0, 0.8),
      ];
    case _Kind.rings:
      return [
        _hit(0.06, _Sound.key, 1.1, 0, 0.8),
        _hit(0.02, _Sound.boom, 0.45, 0, 1.3),
        _hit(end - 0.3, _Sound.whoosh, 0.45, 0, 1.3),
      ];
    case _Kind.assemble:
      return [
        for (var i = 0; i < _pieces(s._a).length; i++)
          _hit(
            0.01 + i * 0.03,
            i.isOdd ? _Sound.pop : _Sound.clack,
            0.55,
            (i % 3) * 0.3 - 0.3,
            0.85 + i * 0.1,
          ),
        _hit(0.16, _Sound.whoosh, 0.35, -0.5, 1.7),
        _hit(0.27, _Sound.glass, 0.4, -0.4),
        if (s._b.isNotEmpty) _hit(0.43, _Sound.pop, 1, 0, 0.7),
        if (s._c.isNotEmpty) _hit(0.68, _Sound.stamp, 0.9, 0.3),
      ];
    case _Kind.build:
      final typed = _pieces(s._b).length;
      final have = s._b.startsWith(s._a) ? _pieces(s._a).length : 0;
      final apart = _every(typed - have, 0.04, 0.2);
      return [
        _hit(0, _Sound.drop, 0.7),
        _hit(0.05, _Sound.type, 0.7),
        _hit(0.2, _Sound.click, 0.8),
        _hit(
          0.24,
          s._thing == KineticObject.lemon ? _Sound.drop : _Sound.key,
          0.7,
          0.3,
          1.3,
        ),
        for (var i = 0; i < typed - have; i++)
          _hit(
            0.36 + i * apart,
            _Sound.type,
            0.8,
            math.min(1, 0.1 + i * 0.06),
            1 + i * 0.05,
          ),
      ];
    case _Kind.smear:
      final emoji = s._b.isNotEmpty;
      return [
        _hit(0, _Sound.glitch, 0.8, 0.2),
        _hit(emoji ? 0.18 : end - 0.09, _Sound.glitch, 0.6, -0.3, 1.4),
        if (emoji) _hit(0.22, _Sound.pop, 0.9, 0, 0.8),
      ];
    case _Kind.symbols:
      final slot = _slot(s), after = s._list.length * slot;
      return [
        for (var i = 0; i < s._list.length; i++)
          _hit(
            i * slot,
            _Sound.blip,
            0.6,
            0,
            _pick(const [1, 1.5, 1.25, 2], i).toDouble(),
          ),
        if (s._thing != null) ...[
          _hit(after, _Sound.click, 0.8),
          _hit(after + 0.04, _Sound.key, 0.8, 0, 0.8),
        ],
      ];
    case _Kind.script:
      return [
        _hit(0, _Sound.scribble, 0.6, -0.3, 0.8),
        if (s._list.length > 1) _hit(0.27, _Sound.scribble, 0.9, 0.3, 1.2),
        if (s._a.isNotEmpty) _hit(0.62, _Sound.key, 1, -0.2),
        if (s._list.length > 2) _hit(0.68, _Sound.pop, 0.8, 0.2, 0.8),
      ];
    case _Kind.orbit:
      return [
        _hit(0, _Sound.whoosh, 0.6, 0, 0.9),
        _hit(0.05, _Sound.pop, 0.8, 0, 1.1),
        _hit(0.13, _Sound.pop, 0.6, 0, 1.6),
        _hit(end - 0.26, _Sound.whoosh, 0.5, 0, 1.6),
      ];
    case _Kind.blocks:
      return [
        _hit(0, _Sound.stamp, 1, 0, 0.9),
        _hit(0.03, _Sound.whoosh, 0.7, 0, 0.7),
        _hit(0.1, _Sound.clack, 0.4, -0.6, 0.6),
        _hit(0.17, _Sound.clack, 0.4, 0.6, 0.52),
        _hit(0.24, _Sound.clack, 0.4, -0.6, 0.44),
        _hit(end - 0.24, _Sound.whoosh, 0.7, 0, 1.4),
      ];
    case _Kind.keys:
      final all = _pieces(s._a).length;
      return [
        for (var i = 0; i < all; i++)
          _hit(
            i * _every(all, 0.045, 0.1) + 0.05,
            _Sound.key,
            1,
            i.isOdd ? 0.3 : -0.3,
            i.isOdd ? 1.15 : 1,
          ),
        if (s._b.isNotEmpty) ...[
          _hit(0.25, _Sound.drop, 0.8),
          _hit(0.4, _Sound.drop, 0.4, 0, 1.3),
        ],
      ];
    case _Kind.huge:
      return [
        _hit(0, _Sound.boom, 1.2),
        _hit(0, _Sound.stamp, 0.8),
        _hit(end - 0.2, _Sound.whoosh, 0.6, 0, 1.2),
      ];
    case _Kind.tags:
      return [
        _hit(0, _Sound.drop, 0.6, -0.3),
        _hit(0.21, _Sound.whoosh, 0.4, 0.4, 1.5),
        for (var i = 0; i < s._list.length; i++)
          _hit(
            0.38 + i * _every(s._list.length, 0.048, 0.38),
            _Sound.pop,
            0.6,
            (i * 3 % 5) * 0.2 - 0.4,
            0.8 * _pow(1.0905, (i % 12).toDouble()),
          ),
      ];
    case _Kind.title:
      return [
        for (var i = 0; i < 5; i++)
          _hit(
            i * 0.075,
            _Sound.clack,
            0.45,
            i.isOdd ? 0.3 : -0.3,
            1 + (i * 3 % 4) * 0.2,
          ),
        _hit(0.36, _Sound.chime, 0.7),
      ];
    case _Kind.lines:
      return [
        for (var i = 0; i < s._list.length; i++)
          _hit(i * 0.035, _Sound.type, 0.5),
      ];
    case _Kind.credit:
      final n = s._list.length;
      return [
        _hit(0.06, _Sound.key),
        for (var i = 0; i < n; i++)
          _hit(
            i * end / n + 0.02,
            i == n - 1 ? _Sound.chime : _Sound.type,
            i == n - 1 ? 0.6 : 0.5,
          ),
      ];
  }
}

/// Every sound of a film. [beat] adds drums and a bass line at that loudness.
List<_Hit> _cues(List<_Placed> placed, double bpm, double beat) {
  final cues = <_Hit>[];
  for (final (:scene, :start, :ms) in placed) {
    final kind = scene._kind;
    for (final (q, sound, gain, pan, pitch) in _hits(scene)) {
      cues.add((start + q / kind.end * ms, sound, gain, pan, pitch));
    }
    // Some scenes go without the beat, to let the piece breathe.
    if (beat <= 0 ||
        const {_Kind.typing, _Kind.lines, _Kind.credit}.contains(kind)) {
      continue;
    }
    final step = 60000 / bpm / 4;
    for (var n = (start / step - 0.01).ceil(); n * step < start + ms - 1; n++) {
      void add(_Sound sound, double gain, [double pan = 0, double pitch = 1]) =>
          cues.add((n * step, sound, gain * beat, pan, pitch));
      if (n % 4 == 0) add(_Sound.kick, 0.95);
      if (n % 4 == 2) add(_Sound.hat, 0.4, 0.15);
      if (n.isOdd) add(_Sound.hat, 0.16, -0.25, 1.3);
      if (n % 8 == 4) add(_Sound.clap, 0.5);
      final note = const [
        1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.5, 0.0, //
        0.0, 0.0, 1.0, 0.0, 0.0, 1.189, 0.0, 0.0,
      ][n % 16];
      if (note > 0) {
        add(
          _Sound.bass,
          0.6,
          0,
          note * const [1.0, 1.0, 0.794, 0.891][n ~/ 16 % 4],
        );
      }
    }
  }
  return cues;
}

const _rate = 44100;

double _tanh(double x) {
  final e = math.exp(2 * _clamp(x, -18, 18));
  return (e - 1) / (e + 1);
}

Float64List _voice(_Sound sound, double p) {
  final samples = Float64List((sound.length * _rate).ceil());
  var seed = 9001;
  double noise() {
    seed = (seed * 1664525 + 1013904223) % 0x100000000;
    return seed / 2147483648 - 1;
  }

  // Keeps only the part of the noise around one frequency.
  var low = 0.0, band = 0.0;
  double around(double input, double hz, double narrow) {
    final f = 2 * math.sin(math.pi * math.min(0.16, hz / _rate));
    low += f * band;
    return band += f * (input - low - narrow * band);
  }

  // A pure tone whose pitch may slide.
  var phase = 0.0;
  double tone(double hz) => math.sin(phase += _tau * hz / _rate);
  double fade(double t, double speed) => math.exp(-t * speed);
  double ring(double t, double hz, double speed) =>
      math.sin(_tau * hz * t) * fade(t, speed);

  double at(double t) => switch (sound) {
    _Sound.type =>
      around(noise(), 3400 * p, 0.5) * fade(t, 150) * 1.1 +
          ring(t, 210 * p, 90) * 0.5,
    _Sound.click =>
      around(noise(), 4200 * p, 0.35) *
          (fade(t, 420) + (t > 0.032 ? 0.6 * fade(t - 0.032, 420) : 0)) *
          1.5,
    _Sound.pop =>
      tone(p * (300 + 620 * (1 - fade(t, 60)))) * fade(t, 48) * 0.85,
    _Sound.drop => tone(p * (170 + 420 * fade(t, 34))) * fade(t, 28) * 0.9,
    _Sound.clack =>
      ring(t, 1240 * p, 95) * 0.5 +
          ring(t, 2310 * p, 130) * 0.32 +
          ring(t, 420 * p, 85) * 0.4 +
          noise() * fade(t, 900) * 0.35,
    _Sound.tin =>
      ring(t, 612 * p, 9) * 0.22 +
          ring(t, 1433 * p, 11) * 0.2 +
          ring(t, 2219 * p, 13) * 0.17 +
          ring(t, 3547 * p, 17) * 0.13 +
          ring(t, 5120 * p, 24) * 0.08 +
          around(noise(), 2600 * p, 0.3) * fade(t, 160) * 0.9,
    _Sound.whoosh => () {
      final x = t / sound.length;
      final swell = math.sin(math.pi * x);
      // What is left below the moving frequency is soft, like air.
      around(noise(), p * (240 + 1700 * swell * swell), 0.7);
      final shape = math.sin(math.pi * _pow(x, 0.8));
      return low * shape * shape * 1.5;
    }(),
    _Sound.key =>
      ring(t, 148 * p, 42) * 0.75 +
          around(noise(), 1500 * p, 0.45) *
              (fade(t, 170) + (t > 0.062 ? 0.45 * fade(t - 0.062, 230) : 0)) *
              1.15 +
          ring(t, 690 * p, 85) * 0.22,
    _Sound.stamp =>
      tone(p * (62 + 150 * fade(t, 42))) * fade(t, 19) * 0.95 +
          around(noise(), 1100 * p, 0.7) * fade(t, 75) * 0.75,
    _Sound.boom =>
      _tanh(tone(p * (37 + 95 * fade(t, 17))) * 1.7) * fade(t, 4.2) * 0.95 +
          around(noise(), 700 * p, 0.8) * fade(t, 34) * 0.6,
    _Sound.glass =>
      ring(t, 2093 * p, 7) * 0.28 +
          ring(t, 3136 * p, 9) * 0.2 +
          ring(t, 5588 * p, 13) * 0.12 +
          ring(t, 7902 * p, 20) * 0.06,
    _Sound.glitch => () {
      // A handful of short buzzes with holes between them.
      final n = (t / 0.0145).floor();
      final kind = (n * 7919 + 13) % 5;
      final hz = p * const [180, 960, 420, 2400, 90][kind];
      final buzz = (t * hz) % 1 < 0.5 ? 0.32 : -0.32;
      return (n % 4 == 2 ? 0 : 1) * buzz * (kind == 3 ? 0.5 : 1) +
          (kind == 4 ? noise() * 0.28 : 0);
    }(),
    _Sound.scribble =>
      around(noise(), p * (2300 + 900 * math.sin(t * 52)), 0.4) *
          math.sin(t * 40).abs() *
          math.sin(math.pi * t / sound.length) *
          0.75,
    _Sound.blip =>
      _tanh(math.sin(_tau * 523.25 * p * t) * 2.2) * fade(t, 26) * 0.42,
    _Sound.chime => () {
      var sum = 0.0;
      for (final (i, hz) in const [523.25, 659.25, 783.99, 1046.5].indexed) {
        final s = t - i * 0.045;
        if (s >= 0) {
          sum +=
              (ring(s, hz * p, 3.4) + 0.3 * ring(s, hz * 2.003 * p, 6)) * 0.19;
        }
      }
      return sum;
    }(),
    _Sound.kick =>
      tone(47 + 135 * fade(t, 46)) * fade(t, 15) + noise() * fade(t, 700) * 0.2,
    _Sound.hat =>
      (noise() - around(noise(), 5200 * p, 0.9)) * fade(t, 110 * p) * 0.42,
    _Sound.clap =>
      around(noise(), 1500, 0.6) *
          (t < 0.033 ? fade(t % 0.011, 260) : fade(t - 0.033, 38)) *
          0.95,
    _Sound.bass =>
      _tanh(
            (math.sin(_tau * 55 * p * t) +
                    0.35 * math.sin(_tau * 110 * p * t)) *
                1.5,
          ) *
          math.min(1, t * 220) *
          fade(t, 9) *
          0.6,
  };

  final last = samples.length - 1;
  for (var i = 0; i <= last; i++) {
    // The last moment fades out, so nothing ends with a tick.
    samples[i] = at(i / _rate) * math.min(1, (last - i) / 220);
  }
  return samples;
}

Uint8List _mixDown(List<_Hit> cues, double duration, double volume) {
  final length = math.max(1, (duration / 1000 * _rate).round());
  final left = Float64List(length), right = Float64List(length);
  final made = <(_Sound, double), Float64List>{};
  for (final (at, sound, gain, pan, exact) in cues) {
    final pitch = (exact * 1000).round() / 1000;
    final voice = made[(sound, pitch)] ??= _voice(sound, pitch);
    final from = math.max(0, (at / 1000 * _rate).round());
    // Equal loudness from left to right.
    final angle = (pan + 1) * math.pi / 4;
    final l = math.cos(angle) * gain * 0.72, r = math.sin(angle) * gain * 0.72;
    final count = math.min(voice.length, length - from);
    for (var i = 0; i < count; i++) {
      left[from + i] += voice[i] * l;
      right[from + i] += voice[i] * r;
    }
  }

  final bytes = ByteData(44 + length * 4);
  void word(int at, String text) {
    for (var i = 0; i < 4; i++) {
      bytes.setUint8(at + i, text.codeUnitAt(i));
    }
  }

  word(0, 'RIFF');
  bytes.setUint32(4, 36 + length * 4, Endian.little);
  word(8, 'WAVE');
  word(12, 'fmt ');
  bytes
    ..setUint32(16, 16, Endian.little)
    ..setUint16(20, 1, Endian.little)
    ..setUint16(22, 2, Endian.little)
    ..setUint32(24, _rate, Endian.little)
    ..setUint32(28, _rate * 4, Endian.little)
    ..setUint16(32, 4, Endian.little)
    ..setUint16(34, 16, Endian.little);
  word(36, 'data');
  bytes.setUint32(40, length * 4, Endian.little);
  // Rounds off the peaks instead of cutting them, and fades the very end.
  for (var i = 0; i < length; i++) {
    final g = math.min(1, (length - 1 - i) / 400) * volume * 0.92 * 32767;
    bytes
      ..setInt16(44 + i * 4, (_tanh(left[i]) * g).round(), Endian.little)
      ..setInt16(46 + i * 4, (_tanh(right[i]) * g).round(), Endian.little);
  }
  return bytes.buffer.asUint8List();
}
