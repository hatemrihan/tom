import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// How the bright point picks something on a screen.
enum StoryGesture { circle, squiggle, tap }

enum _Kind {
  // How long each lasts, in beats, when it does not say.
  logo(2),
  title(6),
  words(4),
  wall(4),
  ask(5),
  act(9),
  mark(4),
  remind(8),
  end(8);

  const _Kind(this.beats);
  final double beats;

  /// Its usual length in seconds, which its movements were made for.
  double get span => beats * 0.6;
}

/// One line of a screen: a patient, a medicine, an order, a message.
@immutable
class StoryRow {
  const StoryRow({
    required this.title,
    this.note = '',
    this.tag = '',
    this.then = '',
    this.on,
  });
  final String title, note;

  /// A small label at the end of the row, and what it changes to once the row is
  /// picked.
  final String tag, then;

  /// A switch at the end of the row. Picking the row turns it on.
  final bool? on;
}

/// A screen of your product: a phone, or a window. Describe it in words, or give
/// a screenshot.
@immutable
class StoryScreen {
  const StoryScreen({
    this.title = '',
    this.note = '',
    this.menu = const [],
    this.rows = const [],
    this.image,
  }) : button = '',
       counts = const [],
       _window = false;

  const StoryScreen.window({
    this.title = '',
    this.note = '',
    this.menu = const [],
    this.button = '',
    this.counts = const [],
    this.rows = const [],
    this.image,
  }) : _window = true;

  final String title, note;

  /// The sidebar of a window, the bar at the foot of a phone. The first is the
  /// open one.
  final List<String> menu;

  /// The main button of a window.
  final String button;

  /// Figures above the rows of a window: a label and a value.
  final List<(String, String)> counts;
  final List<StoryRow> rows;

  /// A screenshot, shown in place of all that.
  final ImageProvider? image;
  final bool _window;
}

/// A reminder that comes in.
@immutable
class StoryAlert {
  const StoryAlert({required this.title, this.note = '', this.time = ''});
  final String title, note, time;
}

/// One scene of a [ProductStory]. `beats` is how long it lasts.
@immutable
class StoryScene {
  /// The logo, with two soft beats of a heart.
  const StoryScene.logo({double? beats}) : this._(_Kind.logo, beats: beats);

  /// One big jumbled word that tidies itself into a title. The accent runs
  /// through the colours.
  const StoryScene.title({
    required String big,
    String text = '',
    required String accent,
    double? beats,
  }) : this._(_Kind.title, a: big, b: text, c: accent, beats: beats);

  /// A line that arrives word by word.
  const StoryScene.words({required String text, double? beats})
    : this._(_Kind.words, a: text, beats: beats);

  /// One word, over and over, that turns into the next scene.
  const StoryScene.wall({required String word, double? beats})
    : this._(_Kind.wall, a: word, beats: beats);

  /// A question around a screen.
  const StoryScene.ask({
    required String before,
    String after = '',
    required StoryScreen screen,
    double? beats,
  }) : this._(_Kind.ask, a: before, b: after, screen: screen, beats: beats);

  /// What to do about it, shown on the screen, and what comes of it. [pick] is
  /// the row that is picked, from 0. On a screenshot, [spot] is what is picked,
  /// with all four numbers from 0 to 1.
  const StoryScene.act({
    required String text,
    StoryGesture gesture = StoryGesture.circle,
    required StoryScreen screen,
    int pick = 0,
    Rect? spot,
    String answer = '',
    String detail = '',
    double? beats,
  }) : this._(
         _Kind.act,
         a: text,
         b: answer,
         c: detail,
         gesture: gesture,
         screen: screen,
         pick: pick,
         spot: spot,
         beats: beats,
       );

  /// A line that gets selected.
  const StoryScene.mark({required String text, double? beats})
    : this._(_Kind.mark, a: text, beats: beats);

  /// Reminders that come in one by one. Up to four.
  const StoryScene.remind({
    String text = '',
    required List<StoryAlert> alerts,
    double? beats,
  }) : this._(_Kind.remind, a: text, alerts: alerts, beats: beats);

  /// A heart that becomes the logo, a last line and an address.
  const StoryScene.end({String line = '', String address = '', double? beats})
    : this._(_Kind.end, a: line, b: address, beats: beats);

  const StoryScene._(
    this._kind, {
    this.beats,
    this._a = '',
    this._b = '',
    this._c = '',
    this._screen,
    this._gesture = StoryGesture.circle,
    this._pick = 0,
    this._spot,
    this._alerts = const [],
  });

  final _Kind _kind;

  /// How long it lasts, in beats. Its usual length when left out.
  final double? beats;
  final String _a, _b, _c;
  final StoryScreen? _screen;
  final StoryGesture _gesture;
  final int _pick;
  final Rect? _spot;
  final List<StoryAlert> _alerts;

  /// The same scene without its screen, which is all the sound needs to know.
  StoryScene get _heard => StoryScene._(
    _kind,
    beats: beats,
    a: _a,
    b: _b,
    c: _c,
    gesture: _gesture,
    alerts: _alerts,
  );
}

const _reception = StoryScreen.window(
  title: 'Reception',
  note: 'Walk-ins and live waiting room',
  button: '+ Walk-in',
  menu: [
    'Dashboard',
    'Appointments',
    'Patients',
    'Doctors',
    'Finance',
    'Analytics',
    'Prints',
    'Settings',
  ],
  counts: [
    ('Upcoming', '6'),
    ('Waiting room', '3'),
    ('With doctor', '2'),
    ('Completed', '14'),
  ],
  rows: [
    StoryRow(
      title: 'Mariam Fouad',
      note: 'Follow-up, 10:20',
      tag: 'With doctor',
    ),
    StoryRow(
      title: 'Omar Khaled',
      note: 'First visit, walk-in',
      tag: 'Just arrived',
      then: 'Waiting room',
    ),
    StoryRow(title: 'Salma Tarek', note: 'Follow-up, 10:40', tag: 'Upcoming'),
    StoryRow(
      title: 'Hana Mostafa',
      note: 'First visit, 11:00',
      tag: 'Upcoming',
    ),
    StoryRow(title: 'Karim Adel', note: 'Follow-up, 11:20', tag: 'Upcoming'),
  ],
);
const _medicine = StoryScreen(
  title: 'My medicine',
  note: 'From your last visit',
  menu: ['Home', 'My care', 'Map', 'Profile'],
  rows: [
    StoryRow(title: 'Vitamin D', note: 'Once a week, Friday', on: true),
    StoryRow(
      title: 'Paracetamol 500 mg',
      note: 'Twice a day, after food',
      on: false,
    ),
    StoryRow(title: 'Eye drops', note: 'Before sleep', on: true),
    StoryRow(title: 'Follow-up visit', note: 'Sunday, 5:00 pm', on: true),
  ],
);

/// The film you get when you pass no scenes: HealNote, a system for clinics and
/// an app for their patients.
const healnoteStory = <StoryScene>[
  StoryScene.logo(),
  StoryScene.title(big: 'Care', text: 'that', accent: 'remembers.'),
  StoryScene.words(text: 'A calmer way to run your'),
  StoryScene.wall(word: 'clinic'),
  StoryScene.ask(before: 'Who’s', after: 'next?', screen: _reception),
  StoryScene.act(
    text: 'Check them in.',
    screen: _reception,
    pick: 1,
    answer: 'Omar is checked in',
    detail: 'He’s in the waiting room, and the doctor can already see him.',
  ),
  StoryScene.ask(before: 'Did I', after: 'take it?', screen: _medicine),
  StoryScene.act(
    text: 'Remind me.',
    gesture: StoryGesture.squiggle,
    screen: _medicine,
    pick: 1,
    answer: 'Reminder is on',
    detail: 'Every day at 8:00 am and 8:00 pm, until 10 January.',
  ),
  StoryScene.mark(text: 'Nobody is forgotten.'),
  StoryScene.remind(
    text: 'Right on time.',
    alerts: [
      StoryAlert(
        title: 'Time for your medicine',
        note: 'Paracetamol 500 mg, after food',
        time: '8:00 am',
      ),
      StoryAlert(
        title: 'Your visit is tomorrow',
        note: 'Sunday, 5:00 pm',
        time: '6:30 pm',
      ),
      StoryAlert(
        title: 'Salma got her reminder',
        note: 'Sent on WhatsApp',
        time: 'now',
      ),
    ],
  ),
  StoryScene.end(
    line: 'Everything is in your hands.',
    address: 'healnote.health',
  ),
];

const _receptionArabic = StoryScreen.window(
  title: 'الاستقبال',
  note: 'الحضور وغرفة الانتظار',
  button: '+ حضور',
  menu: [
    'الرئيسية',
    'المواعيد',
    'المرضى',
    'الأطباء',
    'المالية',
    'التحليلات',
    'الطباعة',
    'الإعدادات',
  ],
  counts: [
    ('قادم', '٦'),
    ('في الانتظار', '٣'),
    ('مع الطبيب', '٢'),
    ('مكتمل', '١٤'),
  ],
  rows: [
    StoryRow(title: 'مريم فؤاد', note: 'متابعة، ١٠:٢٠', tag: 'مع الطبيب'),
    StoryRow(
      title: 'عمر خالد',
      note: 'زيارة أولى، بدون موعد',
      tag: 'وصل الآن',
      then: 'في الانتظار',
    ),
    StoryRow(title: 'سلمى طارق', note: 'متابعة، ١٠:٤٠', tag: 'قادم'),
    StoryRow(title: 'هنا مصطفى', note: 'زيارة أولى، ١١:٠٠', tag: 'قادم'),
    StoryRow(title: 'كريم عادل', note: 'متابعة، ١١:٢٠', tag: 'قادم'),
  ],
);
const _medicineArabic = StoryScreen(
  title: 'أدويتي',
  note: 'من زيارتك الأخيرة',
  menu: ['الرئيسية', 'رعايتي', 'الخريطة', 'حسابي'],
  rows: [
    StoryRow(title: 'فيتامين د', note: 'مرة في الأسبوع، الجمعة', on: true),
    StoryRow(
      title: 'باراسيتامول ٥٠٠ مجم',
      note: 'مرتين يوميًا بعد الأكل',
      on: false,
    ),
    StoryRow(title: 'قطرة للعين', note: 'قبل النوم', on: true),
    StoryRow(title: 'زيارة متابعة', note: 'الأحد، ٥:٠٠ م', on: true),
  ],
);

/// The same film in Arabic, reading from right to left.
const healnoteStoryArabic = <StoryScene>[
  StoryScene.logo(),
  StoryScene.title(big: 'رعاية', accent: 'تتذكرك.'),
  StoryScene.words(text: 'طريقة أهدأ لإدارة'),
  StoryScene.wall(word: 'عيادتك'),
  StoryScene.ask(before: 'مين', after: 'التالي؟', screen: _receptionArabic),
  StoryScene.act(
    text: 'سجّل حضوره.',
    screen: _receptionArabic,
    pick: 1,
    answer: 'تم تسجيل حضور عمر',
    detail: 'هو الآن في غرفة الانتظار، والطبيب يراه في القائمة.',
  ),
  StoryScene.ask(before: 'أخدت', after: 'الدواء؟', screen: _medicineArabic),
  StoryScene.act(
    text: 'فكّرني.',
    gesture: StoryGesture.squiggle,
    screen: _medicineArabic,
    pick: 1,
    answer: 'تم تشغيل التذكير',
    detail: 'كل يوم ٨:٠٠ ص و٨:٠٠ م حتى ١٠ يناير.',
  ),
  StoryScene.mark(text: 'لا أحد يُنسى.'),
  StoryScene.remind(
    text: 'في وقته تمامًا.',
    alerts: [
      StoryAlert(
        title: 'حان وقت الدواء',
        note: 'باراسيتامول ٥٠٠ مجم بعد الأكل',
        time: '٨:٠٠ ص',
      ),
      StoryAlert(title: 'موعدك غدًا', note: 'الأحد، ٥:٠٠ م', time: '٦:٣٠ م'),
      StoryAlert(
        title: 'وصل التذكير إلى سلمى',
        note: 'عبر واتساب',
        time: 'الآن',
      ),
    ],
  ),
  StoryScene.end(line: 'كل شيء بين يديك.', address: 'healnote.health'),
];

typedef _Placed = ({StoryScene scene, double start, double ms});

/// When each scene begins and how long it lasts, in ms.
(List<_Placed>, double) _place(List<StoryScene> scenes, double bpm) {
  final beat = 60000 / math.max(20.0, bpm);
  var start = 0.0;
  final placed = <_Placed>[];
  for (final scene in scenes) {
    final ms = math.max(0.5, scene.beats ?? scene._kind.beats) * beat;
    placed.add((scene: scene, start: start, ms: ms));
    start += ms;
  }
  return (placed, start);
}

/// How long a film lasts.
Duration storyDuration({
  List<StoryScene> scenes = healnoteStory,
  double bpm = 100,
}) => Duration(microseconds: (_place(scenes, bpm).$2 * 1000).round());

/// A product film. Words tumble, a ribbon of colour runs through, your screens
/// are circled and answer, and reminders ring. Every frame is worked out from
/// the time alone.
///
/// Flutter has no sound player of its own, so [onSound] hands you the heartbeat, the
/// bells and the other sounds of the film as a WAV file, to play with the audio
/// package you use.
class ProductStory extends StatefulWidget {
  const ProductStory({
    super.key,
    this.scenes = healnoteStory,
    this.name = 'HealNote',
    this.logo = const NetworkImage('https://tomm.one/art/story/healnote.webp'),
    this.photos = const [],
    this.colors = const [
      Color(0xFF3BB79F),
      Color(0xFF4FB3E8),
      Color(0xFF7A8CF4),
      Color(0xFFEE86B7),
      Color(0xFFFF9F7F),
      Color(0xFFF6CF7A),
    ],
    this.accent = const Color(0xFF2F9E8A),
    this.ink = const Color(0xFF16202C),
    this.paper = const Color(0xFFFDFDFC),
    this.deep = const Color(0xFF12283D),
    this.font,
    this.bpm = 100,
    this.volume = 0.85,
    this.music = 0.7,
    this.loop = true,
    this.time,
    this.onSound,
    this.onStart,
    this.onEnd,
  });

  /// The film, scene by scene. Leave some out, repeat them or put them in
  /// another order.
  final List<StoryScene> scenes;

  /// The name of your product. Its first letter stands in when there is no logo.
  final String name;

  /// Your logo.
  final ImageProvider? logo;

  /// Your photos, behind the questions and the reminders. Without any, the light
  /// is drawn.
  final List<ImageProvider> photos;

  /// The colours the ribbon and the words run through.
  final List<Color> colors;

  /// Colour of the switches and ticks, the words, the light background and the
  /// dark one.
  final Color accent, ink, paper, deep;

  /// The typeface. The app's own when left out.
  final String? font;

  /// The tempo. Every scene is cut to it, so a higher number makes the whole
  /// film faster.
  final double bpm;

  /// How loud the sound given to [onSound] is, and the warm tone below
  /// it. From 0 to 1.
  final double volume, music;

  /// Begin again at the end.
  final bool loop;

  /// Drive it yourself: the moment to show.
  final Duration? time;

  /// Called with the sound of the whole film, as a WAV file.
  final ValueChanged<Uint8List>? onSound;

  /// Called each time the film begins: the moment to start the sound.
  final VoidCallback? onStart;

  /// Called each time the film ends.
  final VoidCallback? onEnd;

  @override
  State<ProductStory> createState() => _ProductStoryState();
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

class _ProductStoryState extends State<ProductStory>
    with SingleTickerProviderStateMixin {
  late final AnimationController _clock = AnimationController(vsync: this)
    ..addStatusListener(_onStatus);
  final _letters = _Letters();
  final _pictures = <ImageProvider, _Held>{};
  bool _still = false;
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
    _load();
    _play();
  }

  @override
  void didUpdateWidget(ProductStory old) {
    super.didUpdateWidget(old);
    _cut();
    _load();
    if (!listEquals(old.scenes, widget.scenes) ||
        old.bpm != widget.bpm ||
        old.volume != widget.volume ||
        old.music != widget.music ||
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
      [for (final scene in widget.scenes) scene._heard],
      widget.bpm,
      widget.music,
      widget.volume,
    ));
    if (mounted && turn == _asked) widget.onSound?.call(wav);
  }

  /// Loads the logo, the photos and the screenshots, and lets go of old ones.
  void _load() {
    final needed = <ImageProvider>{
      ?widget.logo,
      ...widget.photos,
      for (final scene in widget.scenes) ?scene._screen?.image,
    };
    _pictures.removeWhere((provider, held) {
      if (needed.contains(provider)) return false;
      held.dispose();
      return true;
    });
    final config = createLocalImageConfiguration(context);
    for (final one in needed) {
      _pictures[one] ??= _Held(one, config, _arrived);
    }
  }

  /// With animations turned off, the end stands still.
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
    for (final one in _pictures.values) {
      one.dispose();
    }
    super.dispose();
  }

  double get _moment {
    if (_still && widget.time == null) {
      if (_film.isEmpty) return 0;
      final last = _film.lastWhere(
        (s) => s.scene._kind == _Kind.end,
        orElse: () => _film.last,
      );
      return last.start + last.ms * 0.9;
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
      for (final s in widget.scenes) ...[
        if (s._kind == _Kind.title || s._kind == _Kind.ask)
          '${s._a} ${s._b} ${s._c}'
        else ...[
          s._a,
          s._b,
          s._c,
        ],
        for (final alert in s._alerts) alert.title,
      ],
    }.where((t) => t.trim().isNotEmpty).join(' ');
    return Semantics(
      label: said.replaceAll(RegExp(r'\s+'), ' '),
      image: true,
      child: ClipRect(
        child: RepaintBoundary(
          child: CustomPaint(size: Size.infinite, painter: _Film(this, style)),
        ),
      ),
    );
  }
}

class _Film extends CustomPainter {
  _Film(this.state, this.style) : super(repaint: state._clock);
  final _ProductStoryState state;
  final TextStyle style;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || state._film.isEmpty) return;
    final now = state._moment;
    final index = math.max(
      0,
      state._film.lastIndexWhere((s) => now >= s.start),
    );
    final one = state._film[index];
    // The photos are taken in turn by the scenes that have one behind them.
    final photos = state.widget.photos;
    final turn = state._film
        .take(index)
        .where(
          (s) => const {
            _Kind.ask,
            _Kind.mark,
            _Kind.remind,
          }.contains(s.scene._kind),
        )
        .length;
    final kit = _Kit(
      canvas,
      size,
      state.widget,
      style,
      state._letters,
      (provider) => state._pictures[provider]?.image,
      photos.isEmpty ? null : photos[turn % photos.length],
      index == 0 ? null : state._film[index - 1].scene._kind,
    );
    canvas
      ..save()
      ..scale(kit.unit);
    kit.draw(one.scene, (now - one.start) / one.ms * one.scene._kind.span);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_Film old) => true;
}

/* ------------------------------- small maths ------------------------------ */

const _tau = math.pi * 2;
double _clamp(double x) => math.min(1.0, math.max(0.0, x));
double _ramp(double q, double from, double to) =>
    _clamp((q - from) / (to - from));
double _mix(double a, double b, double k) => a + (b - a) * k;
double _pow(double a, double b) => math.pow(a, b).toDouble();
double _out(double x) => 1 - _pow(1 - _clamp(x), 3);
double _inOut(double x) => x < 0.5 ? 4 * x * x * x : 1 - _pow(2 - 2 * x, 3) / 2;

/// Goes a little past the end and settles. [x] is in seconds.
double _spring(double x) =>
    x <= 0 ? 0 : 1 - math.exp(-7.5 * x) * math.cos(11 * x);

/// Two beats of a heart, the first at [at].
double _heartbeat(double q, double at) =>
    math.exp(-_pow((q - at) / 0.07, 2)) +
    0.7 * math.exp(-_pow((q - at - 0.2) / 0.08, 2));

Color _blend(Color a, Color b, double k) => Color.lerp(a, b, k)!;

/* ---------------------------------- words --------------------------------- */

final _rightToLeft = RegExp(
  r'^[^A-Za-z\u00C0-\u024F\u0370-\u052F]*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]',
);
final _joining = RegExp(r'[\u0600-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]');
bool _fromRight(String text) => _rightToLeft.hasMatch(text);
bool _joins(String text) => text.contains(_joining);

/// What moves on its own: letters, or whole words where the letters are joined.
List<String> _pieces(String text) => _joins(text)
    ? [
        for (final part in text.split(RegExp(r'(?<=\s)')))
          if (part.trim().isNotEmpty) part,
      ]
    : text.characters.toList();

/// A letter, its middle from the middle of the line, and its width.
typedef _Letter = ({String t, double x, double w});

/// How a letter differs from where it rests.
class _Look {
  const _Look({
    this.dx = 0,
    this.dy = 0,
    this.turn = 0,
    this.sx = 1,
    this.sy = 1,
    this.alpha = 1,
    this.color,
  });
  final double dx, dy, turn, sx, sy, alpha;
  final Color? color;
}

/// Written letters are kept, because the same few come back in every frame.
class _Letters {
  final _written = <Object, TextPainter>{};
  final _widths = <Object, double>{};

  void forget() {
    for (final one in _written.values) {
      one.dispose();
    }
    _written.clear();
    _widths.clear();
  }

  TextPainter write(String text, TextStyle style, double room) {
    if (_written.length > 2500) forget();
    return _written[(text, style, room)] ??= TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: _fromRight(text) ? TextDirection.rtl : TextDirection.ltr,
      maxLines: 1,
      ellipsis: room.isFinite ? '…' : null,
    )..layout(maxWidth: room);
  }

  /// How wide a text is at a size of 100.
  double width(String text, TextStyle style) => _widths[(text, style)] ??=
      write(text, style, double.infinity).maxIntrinsicWidth;
}

/* --------------------------------- drawing -------------------------------- */

const _white = Color(0xFFFFFFFF);
const _grey = Color(0xFF7B818C);
const _hair = Color(0xFFE9EBEE);
const _night = Color(0xFF0C0F14);
const _tight = -0.025;

/// Draws the scenes, on a stage 720 high, or 720 wide when the frame is tall.
class _Kit {
  _Kit(
    this.canvas,
    Size size,
    this.look,
    this.style,
    this.letters,
    this.picture,
    this.photo,
    this.earlier,
  ) : wide = size.width / size.height >= 1.2 {
    unit = wide
        ? math.min(size.width / 1280, size.height / 720)
        : math.min(size.width / 720, size.height / 900);
    W = size.width / unit;
    H = size.height / unit;
  }
  final Canvas canvas;
  final ProductStory look;
  final TextStyle style;
  final _Letters letters;
  final ui.Image? Function(ImageProvider) picture;
  final ImageProvider? photo;
  final _Kind? earlier;
  final bool wide;
  late final double unit;
  // ignore: non_constant_identifier_names
  late final double W, H;

  /// How solid everything is that is drawn now.
  double solid = 1;

  Color get ink => look.ink;

  Color see(Color color, [double alpha = 1]) =>
      color.withValues(alpha: _clamp(color.a * alpha * solid));
  Paint fill(Color color, [double alpha = 1]) =>
      Paint()..color = see(color, alpha);
  Paint stroke(Color color, double width, [double alpha = 1]) => Paint()
    ..color = see(color, alpha)
    ..style = PaintingStyle.stroke
    ..strokeWidth = math.max(0.01, width)
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round;

  /// Runs [draw] with everything less solid.
  void faint(double alpha, VoidCallback draw) {
    final before = solid;
    solid *= _clamp(alpha);
    draw();
    solid = before;
  }

  void kept(VoidCallback draw) {
    canvas.save();
    draw();
    canvas.restore();
  }

  /// A place in the run of colours, which begins again where it ends.
  Color run(double at) {
    final colors = look.colors;
    if (colors.isEmpty) return const Color(0xFF787878);
    final p = (at % 1) * colors.length;
    final i = p.floor() % colors.length;
    return _blend(colors[i], colors[(i + 1) % colors.length], p - p.floor());
  }

  /// A colour of the run that turns into another as [to] goes to 1.
  Color settle(double x, double q, double to, Color color) =>
      _blend(run(x / 900 - q * 0.45), color, to);

  TextStyle face(double size, int weight, Color color) => style.copyWith(
    color: color,
    fontSize: size,
    height: 1,
    letterSpacing: 0,
    fontWeight:
        FontWeight.values[((weight / 100).round() - 1).clamp(0, 8).toInt()],
  );

  double widthOf(String text, double size, int weight) => text.isEmpty
      ? 0
      : letters.width(text, face(100, weight, ink)) * size / 100;

  ({List<_Letter> list, double wide}) lineOf(
    String text,
    double size,
    int weight,
  ) {
    final parts = _pieces(text);
    final joined = _joins(text), flip = _fromRight(text);
    final gap = joined ? 0.0 : _tight * size;
    final total =
        widthOf(text, size, weight) + gap * math.max(0, parts.length - 1);
    var before = '';
    final list = <_Letter>[];
    for (var i = 0; i < parts.length; i++) {
      final t = joined ? parts[i].trimRight() : parts[i];
      // Measured as part of the line, so pairs such as "To" stay close.
      final from = widthOf(before, size, weight) + gap * i;
      final own = widthOf(t, size, weight);
      before += parts[i];
      final middle = from + own / 2;
      list.add((
        t: t,
        x: flip ? total / 2 - middle : middle - total / 2,
        w: own,
      ));
    }
    return (list: list, wide: total);
  }

  /// The size at which a line still fits.
  double fitted(String text, double size, int weight, double room) => math.min(
    size,
    size * room / math.max(1, lineOf(text, size, weight).wide),
  );

  void glyph(
    String text,
    double x,
    double y,
    double size,
    int weight, [
    _Look to = const _Look(),
  ]) {
    final alpha = _clamp(to.alpha * solid);
    if (alpha <= 0.003 || to.sx.abs() < 0.004 || to.sy.abs() < 0.004) return;
    // In steps too small to see, so that the same letter can be used again.
    int step(double n) => (n * 51).round() * 5;
    final color = to.color ?? ink;
    final painter = letters.write(
      text,
      face(
        100,
        weight,
        Color.fromARGB(
          step(alpha * color.a),
          step(color.r),
          step(color.g),
          step(color.b),
        ),
      ),
      double.infinity,
    );
    canvas
      ..save()
      ..translate(x + to.dx, y + to.dy);
    if (to.turn != 0) canvas.rotate(to.turn);
    canvas.scale(to.sx * size / 100, to.sy * size / 100);
    painter.paint(
      canvas,
      Offset(
        -painter.width / 2,
        35 - painter.computeDistanceToActualBaseline(TextBaseline.alphabetic),
      ),
    );
    canvas.restore();
  }

  void line(
    String text,
    double x,
    double y,
    double size,
    _Look Function(int i, _Letter letter, int count) each, [
    int weight = 500,
  ]) {
    final list = lineOf(text, size, weight).list;
    for (var i = 0; i < list.length; i++) {
      final l = list[i];
      glyph(l.t, x + l.x, y, size, weight, each(i, l, list.length));
    }
  }

  /// Plain text of a screen. [side] is -1 for text that begins at [x], 0 for
  /// text around it and 1 for text that ends there.
  void put(
    String text,
    double x,
    double y,
    double size,
    int weight,
    Color color, {
    int side = -1,
    double room = double.infinity,
  }) {
    if (text.isEmpty || solid <= 0.003) return;
    final painter = letters.write(
      text,
      face(size, weight, see(color)),
      math.max(1, room),
    );
    painter.paint(
      canvas,
      Offset(
        x - painter.width * (side + 1) / 2,
        y - painter.computeDistanceToActualBaseline(TextBaseline.alphabetic),
      ),
    );
  }

  /// Breaks a text into lines that fit. As narrow as it gets without another
  /// line, so no word is left alone at the end.
  List<String> wrap(String text, double size, int weight, double room) {
    List<String> broken(double within) {
      final lines = <String>[];
      for (final word in text.split(RegExp(r'\s+'))) {
        final longer = lines.isEmpty ? word : '${lines.last} $word';
        if (lines.isNotEmpty && widthOf(longer, size, weight) <= within) {
          lines.last = longer;
        } else {
          lines.add(word);
        }
      }
      return lines;
    }

    var best = broken(room);
    for (var within = room * 0.95; within > room * 0.5; within -= room * 0.05) {
      final next = broken(within);
      if (next.length > best.length) break;
      best = next;
    }
    return best;
  }

  RRect box(double x, double y, double w, double h, double r) =>
      RRect.fromRectAndRadius(
        Rect.fromLTWH(x, y, math.max(0, w), math.max(0, h)),
        Radius.circular(math.max(0, math.min(r, math.min(w, h) / 2))),
      );
  void fillBox(
    double x,
    double y,
    double w,
    double h,
    double r,
    Color color, [
    double alpha = 1,
  ]) => canvas.drawRRect(box(x, y, w, h, r), fill(color, alpha));
  void rect(double x, double y, double w, double h, Color color) =>
      canvas.drawRect(Rect.fromLTWH(x, y, w, h), fill(color));
  void dot(double x, double y, double r, Color color, [double alpha = 1]) =>
      canvas.drawCircle(Offset(x, y), math.max(0, r), fill(color, alpha));

  /// A soft shadow, laid under a card as a few faint outlines.
  void shade(
    double x,
    double y,
    double w,
    double h,
    double r,
    double far,
    double strength,
  ) {
    for (var i = 0; i < 9; i++) {
      final g = (i + 1) / 9 * far;
      fillBox(
        x - g,
        y - g + far * 0.45,
        w + g * 2,
        h + g * 2,
        r + g,
        const Color(0xFF0A1428),
        strength * (1 - i / 9) / 5,
      );
    }
  }

  /// Light of one colour that fades out from its middle, over [area].
  void glow(double x, double y, double r, Color color, double a, Rect area) {
    if (r <= 0) return;
    canvas.drawRect(
      area,
      Paint()
        ..shader = ui.Gradient.radial(Offset(x, y), r, [
          see(color, a),
          see(color, 0),
        ]),
    );
  }

  /// A thick line of running colour, from [a] to [b] of a path.
  void ribbon(
    Offset Function(double at) path,
    double a,
    double b,
    double Function(double at) width,
    double shift, [
    double stretch = 1,
  ]) {
    if (b - a < 0.002) return;
    final n = math.max<int>(8, ((b - a) * 110).ceil());
    var from = path(a);
    for (var i = 1; i <= n; i++) {
      final at = _mix(a, b, i / n);
      final to = path(at);
      canvas.drawLine(from, to, stroke(run(at * stretch + shift), width(at)));
      from = to;
    }
  }

  /// The bright point that does things: white, in a ring of colour.
  void spark(double x, double y, double r, double q, [double alpha = 1]) {
    if (alpha <= 0 || r <= 0) return;
    faint(alpha, () {
      for (var i = 0; i < 5; i++) {
        final a = q * 2.4 + i / 5 * _tau;
        final gx = x + math.cos(a) * r * 0.9, gy = y + math.sin(a) * r * 0.9;
        final area = Rect.fromCircle(center: Offset(gx, gy), radius: r * 2);
        glow(gx, gy, r * 2, run(i / 5), 0.85, area);
      }
      dot(x, y, r, _white);
    });
  }

  void cover(
    ui.Image img,
    double x,
    double y,
    double w,
    double h, {
    double zoom = 1,
    double top = 0.5,
  }) {
    final f = math.max(w / img.width, h / img.height) * zoom;
    final iw = img.width * f, ih = img.height * f;
    kept(() {
      canvas
        ..clipRect(Rect.fromLTWH(x, y, w, h))
        ..drawImageRect(
          img,
          Rect.fromLTWH(0, 0, img.width.toDouble(), img.height.toDouble()),
          Rect.fromLTWH(x + (w - iw) / 2, y + (h - ih) * top, iw, ih),
          fill(_white)..filterQuality = FilterQuality.medium,
        );
    });
  }

  /// Your photo, or a dark room with slow coloured light in it.
  void backdrop(double q, {double veil = 0.32, double? w}) {
    final wide = w ?? W;
    // Larger than the frame, so it can turn.
    final far = math.sqrt(wide * wide + H * H) * 0.62;
    final all = Rect.fromLTRB(-far, -far, wide + far, H + far);
    final img = photo == null ? null : picture(photo!);
    if (img != null) {
      cover(img, 0, 0, wide, H, zoom: 1.04 + q * 0.012, top: 0.15);
      canvas.drawRect(all, fill(look.deep, veil));
      return;
    }
    canvas.drawRect(all, fill(look.deep));
    const lights = [
      (0.12, 0.2, 0.62, 0.02),
      (0.88, 0.1, 0.55, 0.3),
      (0.8, 0.95, 0.66, 0.45),
      (0.2, 0.98, 0.5, 0.17),
    ];
    for (var i = 0; i < 4; i++) {
      final (x, y, r, color) = lights[i];
      final tint = run(color);
      canvas.drawRect(
        all,
        Paint()
          ..shader = ui.Gradient.radial(
            Offset(
              wide * (x + 0.05 * math.sin(q * 0.7 + i * 2)),
              H * (y + 0.06 * math.cos(q * 0.6 + i * 1.7)),
            ),
            r * math.max(wide, H),
            [see(tint, 0.5), see(tint, 0.17), see(tint, 0)],
            [0, 0.5, 1],
          ),
      );
    }
  }

  void plain() => rect(-W, -H, W * 3, H * 3, look.paper);

  /// The logo, or the first letter of the name on a tile. [h] is its height.
  void mark(double x, double y, double h, [double alpha = 1]) {
    if (alpha <= 0 || h <= 0.2) return;
    faint(alpha, () {
      final img = look.logo == null ? null : picture(look.logo!);
      if (img != null) {
        final w = h * img.width / img.height;
        canvas.drawImageRect(
          img,
          Rect.fromLTWH(0, 0, img.width.toDouble(), img.height.toDouble()),
          Rect.fromLTWH(x - w / 2, y - h / 2, w, h),
          fill(_white)..filterQuality = FilterQuality.medium,
        );
        return;
      }
      fillBox(x - h / 2, y - h / 2, h, h, h * 0.26, look.accent);
      final name = look.name.trim().characters;
      if (name.isEmpty) return;
      final first = _Look(color: _white);
      glyph(name.first.toUpperCase(), x, y, h * 0.6, 700, first);
    });
  }

  /* ------------------------------- screens ------------------------------ */

  Size sizeOf(StoryScreen screen) =>
      screen._window ? const Size(780, 600) : const Size(390, 800);

  Rect rowBox(StoryScreen screen, int i) => screen._window
      ? Rect.fromLTWH(
          _fromRight(screen.title) ? 28 : 212,
          (screen.counts.isEmpty ? 118 : 206) + i * 76,
          540,
          66,
        )
      : Rect.fromLTWH(24, 212 + i * 104, 342, 92);

  /// What the gesture goes around.
  Rect target(StoryScreen screen, int pick, Rect? spot) {
    final size = sizeOf(screen);
    if (spot != null || screen.image != null) {
      final s = spot ?? const Rect.fromLTWH(0.1, 0.35, 0.8, 0.2);
      return Rect.fromLTWH(
        s.left * size.width,
        s.top * size.height,
        math.max(1, s.width * size.width),
        math.max(1, s.height * size.height),
      );
    }
    final last = math.max<int>(0, screen.rows.length - 1);
    return rowBox(screen, pick.clamp(0, last).toInt());
  }

  void toggle(double x, double y, double on) {
    final color = _blend(const Color(0xFFD5D9DF), look.accent, on);
    fillBox(x, y - 14, 50, 28, 14, color);
    dot(x + 14 + on * 22, y, 11, _white);
  }

  /// A screen of the product, at its own size, from its top left corner. [done]
  /// is how far the picked row has changed.
  void drawScreen(StoryScreen screen, int pick, double done) {
    final Size(width: w, height: h) = sizeOf(screen);
    final phone = !screen._window;
    final r = phone ? 54.0 : 18.0;
    shade(0, 0, w, h, r, phone ? 46 : 38, 0.2);
    if (phone) {
      // Only the rim, so nothing dark lies under a screen that fills the card.
      for (final (at, thick, color) in const [
        (-5.0, 12.0, _night),
        (-7.75, 1.5, Color(0xFF2A2F38)),
      ]) {
        canvas.drawRRect(
          box(at, at, w - at * 2, h - at * 2, r - at),
          stroke(color, thick),
        );
      }
    }
    fillBox(0, 0, w, h, r, _white);
    kept(() {
      canvas.clipRRect(box(0, 0, w, h, r));
      final img = screen.image == null ? null : picture(screen.image!);
      if (img != null) {
        cover(img, 0, 0, w, h, top: 0);
      } else {
        inside(screen, w, h, phone, pick, done);
      }
      if (phone) fillBox(w / 2 - 54, 12, 108, 31, 16, _night);
    });
    if (!phone) {
      canvas.drawRRect(
        box(0, 0, w, h, r),
        stroke(const Color(0xFF0A1428), 1, 0.1),
      );
    }
  }

  void inside(
    StoryScreen screen,
    double w,
    double h,
    bool phone,
    int pick,
    double done,
  ) {
    final flip = _fromRight(screen.title);

    /// Text from the side the reading begins on.
    void from(
      String text,
      double x,
      double y,
      double size,
      int weight,
      Color color, [
      double room = double.infinity,
    ]) => put(
      text,
      flip ? w - x : x,
      y,
      size,
      weight,
      color,
      side: flip ? 1 : -1,
      room: room,
    );
    double to(double x, double wide) => flip ? w - x - wide : x;

    if (phone) {
      put('9:41', 34, 38, 16, 600, ink);
      canvas.drawRRect(box(330, 26, 26, 13, 4), stroke(ink, 1.5));
      fillBox(332.5, 28.5, 17, 8, 2, ink);
      mark(flip ? w - 42 : 42, 92, 32);
      from(screen.title, 24, 154, 27, 650, ink, 342);
      from(screen.note, 24, 182, 15.5, 400, _grey, 342);
    } else {
      // The sidebar.
      rect(to(184, 1), 0, 1, h, _hair);
      mark(flip ? w - 36 : 36, 40, 28);
      from(look.name, 60, 46, 16.5, 650, ink, 118);
      for (final (i, item) in screen.menu.take(9).indexed) {
        final y = 100.0 + i * 42;
        if (i == 0) {
          fillBox(to(14, 156), y - 17, 156, 34, 8, const Color(0xFFF0F2F4));
        }
        final square = i == 0 ? look.accent : const Color(0xFFC3C8D0);
        fillBox(to(26, 11), y - 5.5, 11, 11, 3.5, square);
        from(
          item,
          48,
          y + 5,
          14.5,
          i == 0 ? 600 : 400,
          i == 0 ? ink : const Color(0xFF565D69),
          118,
        );
      }
      from(screen.title, 212, 50, 25, 650, ink, 330);
      from(screen.note, 212, 74, 14, 400, _grey, 330);
      if (screen.button.isNotEmpty) {
        final wide = widthOf(screen.button, 14.5, 550) + 34;
        final x = flip ? 28.0 : w - 28 - wide;
        fillBox(x, 28, wide, 40, 10, ink);
        put(screen.button, x + wide / 2, 53, 14.5, 550, _white, side: 0);
      }
      rect(to(184, w - 184), 94, w - 184, 1, _hair);
      final counts = screen.counts.take(4).toList();
      for (final (i, (label, value)) in counts.indexed) {
        final each = 540 / counts.length;
        from(value, 212 + i * each, 146, 29, 650, run(i / counts.length));
        from(label, 212 + i * each, 170, 13, 400, _grey, each - 12);
      }
    }

    for (final (i, row) in screen.rows.take(5).indexed) {
      final b = rowBox(screen, i);
      final change = i == pick ? done : 0.0;
      if (phone) {
        fillBox(b.left, b.top, b.width, b.height, 20, const Color(0xFFF6F7F9));
        fillBox(
          b.left,
          b.top,
          b.width,
          b.height,
          20,
          look.accent,
          0.13 * change,
        );
      } else {
        fillBox(
          b.left - 8,
          b.top,
          b.width + 16,
          b.height,
          12,
          look.accent,
          0.13 * change,
        );
        rect(b.left, b.bottom + 4.5, b.width, 1, _hair);
      }
      final near = phone ? 18.0 : 0.0;
      final y = b.center.dy;
      final at = flip ? w - b.right : b.left;
      final tint = run(i * 0.23 + 0.05);
      final mid = flip ? w - at - near - 22 : at + near + 22;
      dot(mid, y, 22, _blend(tint, _white, 0.72));
      final initials = row.title
          .replaceFirst(RegExp(r'^(Dr\.?|د\.)\s*'), '')
          .split(RegExp(r'\s+'))
          .where((word) => !RegExp(r'^([\d\u0660-\u0669]|$)').hasMatch(word))
          .take(_joins(row.title) ? 1 : 2)
          .map((word) => word.characters.first)
          .join();
      if (initials.isNotEmpty) {
        final dark = _blend(tint, ink, 0.55);
        glyph(initials, mid, y, 15, 650, _Look(color: dark));
      }
      final tagged = change > 0.5 && row.then.isNotEmpty ? row.then : row.tag;
      final end = row.on != null
          ? 60.0
          : tagged.isEmpty
          ? 0.0
          : widthOf(tagged, 13, 600) + 34;
      final room = b.width - near * 2 - 58 - end;
      final low = row.note.isEmpty ? y + 6 : y - 3;
      from(row.title, at + near + 58, low, 17, 600, ink, room);
      from(row.note, at + near + 58, y + 19, 14, 400, _grey, room);
      if (row.on != null) {
        final on = math.max(row.on! ? 1.0 : 0.0, change);
        toggle(to(at + b.width - near - 50, 50), y, on);
      } else if (tagged.isNotEmpty) {
        final wide = widthOf(tagged, 13, 600) + 24;
        final tone = change > 0.5 ? look.accent : run(i * 0.23 + 0.35);
        final pop = change > 0.5
            ? 1 + 0.12 * math.sin(math.pi * _ramp(change, 0.5, 1))
            : 1.0;
        final x = to(at + b.width - near - wide, wide) + wide / 2;
        fillBox(
          x - wide / 2 * pop,
          y - 14 * pop,
          wide * pop,
          28 * pop,
          14 * pop,
          tone,
          0.16,
        );
        put(tagged, x, y + 4.7, 13, 600, _blend(tone, ink, 0.45), side: 0);
      }
    }

    if (phone && screen.menu.isNotEmpty) {
      rect(0, h - 92, w, 92, _white);
      rect(0, h - 92, w, 1, _hair);
      final menu = screen.menu.take(4).toList();
      for (final (i, item) in menu.indexed) {
        final x =
            (flip ? menu.length - 1 - i + 0.5 : i + 0.5) * (w / menu.length);
        final open = i == 0;
        fillBox(
          x - 11,
          h - 76,
          22,
          22,
          7,
          open ? look.accent : const Color(0xFFCFD4DB),
        );
        put(
          item,
          x,
          h - 34,
          12.5,
          open ? 650 : 400,
          open ? look.accent : _grey,
          side: 0,
          room: w / menu.length - 6,
        );
      }
    }
  }

  /// Coloured light over a screen that is listening.
  void haze(double w, double h, double r, double q, double amount) {
    if (amount <= 0) return;
    faint(amount, () {
      kept(() {
        canvas.clipRRect(box(0, 0, w, h, r));
        final all = Rect.fromLTWH(0, 0, w, h);
        canvas.drawRect(all, fill(run(0.42), 0.4));
        for (var i = 0; i < 4; i++) {
          glow(
            w * (0.5 + 0.55 * math.cos(q * 1.3 + i * _tau / 4)),
            h * (0.5 + 0.45 * math.sin(q * 1.1 + i * _tau / 4)),
            math.max(w, h) * 0.55,
            run(i / 4 + q * 0.05),
            0.62,
            all,
          );
        }
      });
    });
  }

  /// The way the point goes over what is picked.
  Offset Function(double at) gesturePath(StoryGesture kind, Rect b) {
    if (kind == StoryGesture.squiggle) {
      return (at) => Offset(
        b.left + b.width * _mix(0.1, 0.92, at),
        b.center.dy +
            math.sin(at * _tau * 4.5) *
                b.height *
                0.3 *
                (0.75 + 0.25 * math.sin(at * 7)),
      );
    }
    // By hand: it starts a little inside and overshoots.
    return (at) {
      final a = -2.2 + at * _tau * 1.08, r = 0.94 + at * 0.12;
      return Offset(
        b.center.dx + math.cos(a) * (b.width / 2 + 4) * r,
        b.center.dy + math.sin(a) * (b.height / 2 + 15) * r,
      );
    };
  }

  /* -------------------------------- scenes ------------------------------ */

  /// Draws a scene at [q] seconds, as if it had its usual length.
  void draw(StoryScene s, double q) {
    final end = s._kind.span;
    switch (s._kind) {
      case _Kind.logo:
        logo(q, end);
      case _Kind.title:
        title(s, q, end);
      case _Kind.words:
        words(s, q, end);
      case _Kind.wall:
        wall(s, q, end);
      case _Kind.ask:
        ask(s, q, end);
      case _Kind.act:
        act(s, q, end);
      case _Kind.mark:
        selected(s, q, end);
      case _Kind.remind:
        remind(s, q, end);
      case _Kind.end:
        closing(s, q);
    }
  }

  void logo(double q, double end) {
    plain();
    final away = _inOut(_ramp(q, end - 0.3, end));
    final beat = 0.09 * _heartbeat(q, 0.42);
    mark(W / 2, H / 2, 120 * (_spring(q + 0.12) + beat) * (1 - away));
    final a = q * 6.5 - 2;
    spark(
      W / 2 + math.cos(a) * 112,
      H / 2 + math.sin(a) * 96,
      7 * _ramp(q, 0.1, 0.3) * (1 - away),
      q,
    );
  }

  void title(StoryScene s, double q, double end) {
    plain();
    final whole = [s._a, s._b, s._c].where((t) => t.isNotEmpty).join(' ');
    if (whole.isEmpty) return;
    final size = fitted(whole, wide ? 68 : 60, 500, W * 0.88);
    final huge = fitted(s._a, 330, 500, W * 0.74);
    final small = lineOf(whole, size, 500);
    final big = lineOf(s._a, huge, 500);
    final n = big.list.length;
    final joined = _joins(whole);
    final away = _ramp(q, end - 0.22, end);
    final accentFrom = small.list.length - _pieces(s._c).length;
    for (final (i, p) in small.list.indexed) {
      final here = W / 2 + p.x;
      if (i < n && (joined || p.t == big.list[i].t)) {
        // The big letters tumble in, then fly to their place in the line.
        final go = _inOut(_ramp(q, 0.95 + i * 0.03, 1.45 + i * 0.03));
        final come = _spring(q + 0.05 - i * 0.035);
        final lift = math.sin(i * 2.4 + 0.6);
        final y = _mix(
          H / 2 + lift * huge * 0.14 + math.sin(q * 3 + i) * 6,
          H / 2,
          go,
        );
        glyph(
          p.t,
          _mix(W / 2 + big.list[i].x * 0.94, here, go),
          y - math.sin(go * math.pi) * 40,
          _mix(huge, size, go),
          500,
          _Look(
            turn: (1 - go) * (math.cos(i * 1.9) * 0.2 + (1 - come) * 0.9),
            sx: come,
            sy: come,
            alpha: 1 - away,
          ),
        );
        continue;
      }
      final late = 1.25 + (i - n) * 0.028;
      final come = _spring(q - late);
      glyph(
        p.t,
        here,
        H / 2,
        size,
        500,
        _Look(
          dy: (1 - come) * 46,
          turn: (1 - come) * 0.5,
          sx: come,
          sy: come,
          alpha: _ramp(q, late, late + 0.1) * (1 - away),
          color: i >= accentFrom ? settle(here, q, 0, ink) : ink,
        ),
      );
    }
    // The point goes round the finished line, then lands at its end.
    final around = _ramp(q, 1.1, 2.9);
    if (around <= 0) return;
    final a = -2.6 + _inOut(around) * _tau * 1.42;
    final land = _inOut(_ramp(q, 2.5, 3));
    final rx = small.wide / 2 + 36;
    Offset path(double at) =>
        Offset(W / 2 + math.cos(at) * rx, H / 2 + math.sin(at) * size * 1.25);
    if (land < 1) {
      ribbon(
        (at) => path(_mix(a - 1.5 * (1 - land), a, at)),
        0,
        1,
        (at) => 5 * at * (1 - land),
        q * 0.3,
      );
    }
    final to = path(a);
    spark(to.dx, to.dy, 8 * _ramp(q, 1.1, 1.3) * (1 - land), q);
  }

  void words(StoryScene s, double q, double end) {
    plain();
    final list = [
      for (final word in s._a.trim().split(RegExp(r'\s+')))
        if (word.isNotEmpty) word,
    ];
    if (list.isEmpty) return;
    final flip = _fromRight(s._a);
    final size = fitted(s._a, wide ? 68 : 58, 500, W * 0.88);
    final gap = size * 0.26;
    final wides = [for (final word in list) lineOf(word, size, 500).wide];
    final each = math.min(0.3, (end - 0.7) / list.length);
    // The line keeps itself in the middle as it grows.
    final grown = [
      for (var i = 0; i < list.length; i++)
        _out(_ramp(q, i * each - 0.04, i * each + 0.24)),
    ];
    var total = 0.0;
    for (var i = 0; i < list.length; i++) {
      total += (wides[i] + (i > 0 ? gap : 0)) * grown[i];
    }
    var x = 0.0;
    for (var i = 0; i < list.length; i++) {
      x += (i > 0 ? gap : 0) * grown[i];
      final middle = x + wides[i] * grown[i] / 2;
      x += wides[i] * grown[i];
      final at = W / 2 + (flip ? total / 2 - middle : middle - total / 2);
      line(list[i], at, H / 2, size, (_, p, _) {
        final place = (flip ? W - at - p.x : at + p.x) / W;
        final wash =
            _ramp(q, end - 0.75, end - 0.15) * _ramp(place, 0.15, 0.85);
        return _Look(
          dx: (1 - grown[i]) * (flip ? -60 : 60),
          alpha: grown[i] * grown[i],
          color: settle(at + p.x, q, 1 - wash, ink),
        );
      });
    }
  }

  void wall(StoryScene s, double q, double end) {
    plain();
    if (s._a.trim().isEmpty) return;
    final turn = -1.35 * _pow(_inOut(_ramp(q, end * 0.3, end)), 1.35);
    final size = (H * 0.17).clamp(70.0, 150.0);
    final dark = _inOut(_ramp(q, end * 0.32, end * 0.62));
    final word = lineOf(s._a, size, 500);
    final step = word.wide + size * 0.42;
    final far = math.sqrt(W * W + H * H) * 0.62;
    final near =
        1.12 -
        0.12 * _out(_ramp(q, 0, 0.5)) +
        0.35 * _pow(_ramp(q, end * 0.6, end), 2);
    canvas
      ..save()
      ..translate(W / 2, H / 2)
      ..rotate(turn)
      ..scale(near);
    final rows = (far / (size * 1.08)).ceil(), across = (far / step).ceil();
    for (var row = -rows; row <= rows; row++) {
      final slide = (q * 150 * (row.isOdd ? 1 : -1) + row * step * 0.37) % step;
      for (var at = -across - 1; at <= across; at++) {
        for (final p in word.list) {
          final x = at * step + slide + p.x;
          final phase = x / 260 + row * 0.35 + q * 1.6;
          final y = row * size * 1.12 + math.sin(phase) * size * 0.3;
          if (x.abs() > far + size || y.abs() > far + size) continue;
          glyph(
            p.t,
            x,
            y,
            size,
            500,
            _Look(
              turn: math.cos(phase) * size * 0.3 / 260,
              color: settle(x + row * 130, q, dark, ink),
            ),
          );
        }
      }
    }
    canvas.restore();
  }

  void ask(StoryScene s, double q, double end) {
    final screen = s._screen!;
    final spin = earlier == _Kind.wall ? 1 - _out(_ramp(q, 0, 0.85)) : 0.0;
    canvas
      ..save()
      ..translate(W / 2, H / 2)
      ..rotate(spin * 1.3)
      ..scale(1 + spin * 0.45)
      ..translate(-W / 2, -H / 2);
    backdrop(q);
    final Size(width: sw, height: sh) = sizeOf(screen);
    final room = screen._window
        ? math.min(W * (wide ? 0.54 : 0.86), H * 0.76 * sw / sh) * sh / sw
        : H * (wide ? 0.84 : 0.56);
    final rise = _spring(q + 0.08);
    final away = _pow(_ramp(q, end - 0.24, end), 2);
    final x = W / 2;
    final y = H / 2 + (1 - rise) * H * 0.5 + away * H + math.sin(q * 1.5) * 5;
    final half = room * sw / sh * 0.5;

    // One turn around the screen: behind it above, in front of it below.
    final rx = math.min(W * 0.46, half + W * 0.2);
    final ry = math.min(H * 0.34, room * 0.42);
    double turned(double at) => -0.5 + at * _tau * 1.5;
    Offset path(double at) {
      final a = turned(at);
      return Offset(
        x + math.cos(a) * rx * (1.35 - at * 0.35),
        H / 2 + math.sin(a) * ry + math.cos(a) * 60,
      );
    }

    final head = _inOut(_ramp(q, 0.12, 1.5)) * 1.02;
    final tail = _inOut(_ramp(q, 0.55, 1.9)) * 1.03;
    void around(bool front) {
      const cuts = 48;
      for (var i = 0; i < cuts; i++) {
        final from = math.max(tail, i / cuts);
        final to = math.min(head, (i + 1) / cuts);
        if (to <= from) continue;
        if ((math.sin(turned((i + 0.5) / cuts)) > 0) != front) continue;
        ribbon(
          path,
          from,
          to,
          (at) => _mix(78, 12, at) * (0.8 + 0.3 * math.sin(turned(at))),
          -q * 0.2,
          0.9,
        );
      }
    }

    around(false);
    canvas
      ..save()
      ..translate(x, y)
      ..rotate((1 - rise) * 0.2)
      ..scale(room / sh)
      ..translate(-sw / 2, -sh / 2);
    drawScreen(screen, -1, 0);
    final listening = 0.85 * _inOut(_ramp(q, end - 0.85, end - 0.35));
    haze(sw, sh, screen._window ? 18 : 54, q, listening);
    canvas.restore();
    around(true);

    void say(String text, int side, double late) {
      if (text.isEmpty) return;
      final space = wide ? W / 2 - half - 50 : W * 0.86;
      final size = fitted(text, wide ? 66 : 62, 500, space);
      final cx = wide ? x + side * (half + (W / 2 - half) / 2) : W / 2;
      final cy = wide ? H / 2 : H / 2 + side * (room / 2 + (H - room) / 4);
      line(text, cx, cy, size, (i, _, _) {
        final from = late + i * 0.035;
        final come = _spring(q - from);
        return _Look(
          dy: (1 - come) * 90,
          turn: (1 - come) * (i.isOdd ? 0.7 : -0.5),
          alpha: _ramp(q, from, from + 0.14) * (1 - away),
          color: _white,
        );
      });
    }

    final flip = wide && _fromRight(s._a);
    say(s._a, flip ? 1 : -1, 0.85);
    say(s._b, flip ? -1 : 1, 1.1);
    canvas.restore();
  }

  void act(StoryScene s, double q, double end) {
    const cut = 0.36;
    final screen = s._screen!, text = s._a, gesture = s._gesture;
    q < cut ? backdrop(q) : plain();

    // The words sit in the middle, then make room for the screen.
    final open = _inOut(_ramp(q, 0.85, 1.35));
    final mirrored =
        wide && (gesture == StoryGesture.squiggle) != _fromRight(text);
    final card = wide
        ? Rect.fromLTWH(mirrored ? 34 : W * 0.5, 34, W * 0.5 - 34, H - 68)
        : Rect.fromLTWH(34, H * 0.37, W - 68, H * 0.63 - 34);
    final tx = wide ? _mix(W / 2, W * (mirrored ? 0.75 : 0.25), open) : W / 2;
    final ty = wide ? H / 2 : _mix(H / 2, H * 0.185, open);
    final size = fitted(
      text,
      76,
      500,
      _mix(W * 0.8, wide ? W * 0.4 : W * 0.8, open),
    );

    ribbon(
      (at) => Offset(
        W * (0.86 - 0.62 * math.sin(at * 2.6) + 0.3 * at * at),
        H * (1.15 - 1.5 * at + 0.16 * math.sin(at * 7)),
      ),
      _out(_ramp(q, 0.26, 0.75)) * 1.02,
      _out(_ramp(q, 0, 0.42)),
      (_) => H * 0.42,
      q * 0.4,
      0.55,
    );

    // Where something is circled, the words go round too: they become a line
    // that leaves them in a ring.
    final ringFrom = gesture == StoryGesture.circle ? 2.0 : 1e6;
    final melt = _inOut(_ramp(q, ringFrom, ringFrom + 0.28));
    final spread = math.sin(math.pi * _ramp(q, 0.8, 1.45));
    if (melt < 1) {
      line(text, tx, ty, size, (i, p, _) {
        final late = 0.08 + i * 0.02;
        final come = _spring(q - late);
        return _Look(
          dx: p.x * spread * 0.3 + melt * (size * 1.2 - p.x),
          dy: (1 - come) * 50,
          sx: 1 - melt * 0.85,
          turn: (1 - come) * 0.5,
          alpha: _ramp(q, late, late + 0.1) * (1 - _pow(melt, 4)),
          color: q < cut
              ? _white
              : settle(tx + p.x, q, 1 - math.max(spread, melt), ink),
        );
      });
    }
    final loop = _ramp(q, ringFrom + 0.12, ringFrom + 1.05);
    if (loop > 0 && text.trim().isNotEmpty) {
      ring(
        text,
        tx,
        ty,
        size,
        q,
        loop,
        _ramp(q, ringFrom + 0.95, ringFrom + 1.5),
      );
    }

    if (open > 0) {
      canvas
        ..save()
        ..translate(
          wide ? (1 - open) * W * (mirrored ? -0.55 : 0.55) : 0,
          wide ? 0 : (1 - open) * H * 0.7,
        );
      shade(card.left, card.top, card.width, card.height, 34, 34, 0.13);
      canvas.clipRRect(box(card.left, card.top, card.width, card.height, 34));
      kept(() {
        // A hair inside the card, so it does not show around a screen that
        // fills it.
        final hair = card.deflate(1.5);
        canvas
          ..clipRRect(box(hair.left, hair.top, hair.width, hair.height, 32.5))
          ..translate(wide ? 0 : -card.left, 0);
        backdrop(q + 3, veil: 0.12, w: wide ? W * 1.4 : W);
      });
      demonstrate(s, screen, card, q, open);
      canvas.restore();
    }
    final last = _ramp(q, end - 0.14, end);
    if (last > 0) {
      canvas.drawRect(Offset.zero & Size(W, H), fill(look.deep, last * 0.35));
    }
  }

  /// The words of an act, standing on a ring that turns.
  void ring(
    String text,
    double tx,
    double ty,
    double size,
    double q,
    double loop,
    double inked,
  ) {
    final rx = math.min(wide ? W * 0.185 : W * 0.32, 235.0);
    final ry = math.min(rx * 0.62, wide ? H * 0.3 : H * 0.12);
    const tilt = -0.32;
    final ct = math.cos(tilt), st = math.sin(tilt);
    Offset place(double a) {
      final px = math.cos(a) * rx, py = math.sin(a) * ry;
      return Offset(tx + px * ct - py * st, ty + px * st + py * ct);
    }

    final flip = _fromRight(text);
    // The near side, below, is the one that can be read.
    final way = flip ? 1.0 : -1.0;
    // As many times as fit, set apart evenly.
    final small = math.min(size, rx * 0.29);
    final round = _tau * math.sqrt((rx * rx + ry * ry) / 2);
    final word = lineOf(text, small, 500);
    final times = math.max<int>(1, (round / (word.wide + small * 0.5)).floor());
    final turned = (3.9 - q) * 0.3 * way;
    final start = math.pi / 2 - way * _tau * 0.5 / times;
    final head = _inOut(_ramp(loop, 0, 0.8));
    final tail = _inOut(_ramp(loop, 0.25, 1));
    if (tail < 1) {
      ribbon(
        (at) => place(start + way * at * _tau),
        tail,
        head,
        (at) => 44 * (0.55 + 0.45 * math.sin(at * 5 + 1)),
        q * 0.3,
        0.8,
      );
    }
    for (var t = 0; t < times; t++) {
      for (final p in word.list) {
        final along = (t + 0.5) / times + (flip ? -p.x : p.x) / round;
        if (along % 1 > tail) continue;
        final a = start + way * along * _tau + turned;
        final at = place(a);
        // The letters stand on the ring, so they turn away at its sides and
        // show their backs at the far end.
        final dx = -math.sin(a) * way * (flip ? -1 : 1);
        final dy = math.cos(a) * way * ry / rx * (flip ? -1 : 1);
        canvas
          ..save()
          ..translate(at.dx, at.dy)
          ..rotate(tilt)
          ..transform(
            (Matrix4.identity()
                  ..setEntry(0, 0, dx)
                  ..setEntry(1, 0, dy))
                .storage,
          );
        glyph(
          p.t,
          0,
          0,
          small,
          500,
          _Look(
            color: settle(at.dx, q, inked, ink),
            alpha: 0.6 + 0.4 * math.sin(a),
          ),
        );
        canvas.restore();
      }
    }
  }

  /// The screen of an act: the gesture, what is picked, and the answer.
  void demonstrate(
    StoryScene s,
    StoryScreen screen,
    Rect card,
    double q,
    double open,
  ) {
    final Size(width: sw, height: sh) = sizeOf(screen);
    final gesture = s._gesture;
    final b = target(screen, s._pick, s._spot);
    final zoom = _inOut(_ramp(q, 2.95, 3.6));
    final far = screen._window
        ? card.width * 1.16 / sw
        : math.min(card.height * 0.93 / sh, card.width * 0.8 / sw);
    final close = [
      card.width * 0.9 / b.width,
      card.height * 0.4 / b.height,
      far * 2.6,
    ].reduce(math.min);
    final scale = math.exp(
      _mix(math.log(far), math.log(math.max(far, close)), zoom),
    );
    // What is in the middle of the card: the screen, then what was picked.
    final rest = screen._window
        ? sw * (_fromRight(screen.title) ? 0.45 : 0.55)
        : sw / 2;
    // Never past the edge of a screen that is wide enough to fill the card.
    final half = card.width / 2 / scale;
    final middle = sw > half * 2
        ? math.min(sw - half, math.max(half, b.center.dx))
        : b.center.dx;
    final fx = _mix(rest, middle, zoom), fy = _mix(sh / 2, b.center.dy, zoom);
    final centre =
        card.top + card.height * _mix(0.5, s._b.isEmpty ? 0.5 : 0.33, zoom);
    canvas
      ..save()
      ..translate(card.center.dx, centre)
      ..rotate((1 - zoom) * (0.13 - 0.05 * open))
      ..scale(scale)
      ..translate(-fx, -fy);
    drawScreen(screen, s._pick, _ramp(q, 3.75, 4.05));
    final listening =
        _inOut(_ramp(q, 1.35, 1.7)) * (1 - _inOut(_ramp(q, 3.35, 3.8)));
    haze(sw, sh, screen._window ? 18 : 54, q, listening * 0.9);

    final tap = gesture == StoryGesture.tap;
    final path = gesturePath(gesture, b);
    final drawn = tap ? 0.0 : _inOut(_ramp(q, 1.7, 2.75));
    final fade = 1 - _ramp(q, 3.05, 3.35);
    final unit = 1 / far;
    if (drawn > 0 && fade > 0) {
      final way = Path()..moveTo(path(0).dx, path(0).dy);
      for (var i = 1; i <= 90; i++) {
        final to = path(i / 90 * drawn);
        way.lineTo(to.dx, to.dy);
      }
      canvas.drawPath(way, stroke(_white, 6.5 * unit, fade));
    }
    final hand = tap ? b.center : path(drawn);
    final press = tap ? 1 - 0.35 * math.sin(math.pi * _ramp(q, 2.3, 2.6)) : 1.0;
    spark(
      hand.dx,
      hand.dy,
      12 * unit * press * _out(_ramp(q, 1.45, 1.75)) * fade,
      q,
    );
    final wave = tap ? _ramp(q, 2.4, 3.1) : 0.0;
    if (wave > 0 && wave < 1) {
      canvas.drawCircle(
        hand,
        (12 + 70 * _out(wave)) * unit,
        stroke(_white, 4 * unit, 1 - wave),
      );
    }
    // Corners close in on what was picked.
    if (q > 3.2) {
      final around = b.inflate(_mix(46, 9, _spring(q - 3.2)));
      final arm = math.min(26.0, b.height * 0.34);
      const r = 14.0;
      final way = Path();
      for (final (at, dx, dy) in [
        (around.topLeft, 1, 1),
        (around.topRight, -1, 1),
        (around.bottomRight, -1, -1),
        (around.bottomLeft, 1, -1),
      ]) {
        way
          ..moveTo(at.dx, at.dy + dy * (arm + r))
          ..lineTo(at.dx, at.dy + dy * r)
          ..quadraticBezierTo(at.dx, at.dy, at.dx + dx * r, at.dy)
          ..lineTo(at.dx + dx * (arm + r), at.dy);
      }
      canvas.drawPath(way, stroke(look.accent, 4, _ramp(q, 3.2, 3.4)));
    }
    canvas.restore();
    if (s._b.isEmpty || q <= 3.6) return;

    final up = _spring((q - 3.6) * 0.85);
    final flip = _fromRight(s._b);
    const pad = 34.0;
    final notes = s._c.isEmpty
        ? const <String>[]
        : wrap(s._c, 21, 400, card.width - pad * 2);
    // High enough to hide where the screen ends.
    final tall = math.max(
      168.0 + notes.length * 29,
      math.min(
        card.height * 0.6,
        card.bottom - centre - (sh - fy) * scale + 40,
      ),
    );
    final y = card.bottom - tall * up;
    shade(card.left, y, card.width, tall + 80, 32, 36, 0.16);
    fillBox(card.left, y, card.width, tall + 80, 32, _white);
    fillBox(card.center.dx - 24, y + 14, 48, 5, 2.5, const Color(0xFFCFD4DB));
    double side(double at) => flip ? card.right - at : card.left + at;
    final ox = side(pad + 24);
    dot(ox, y + 68, 24 * _spring(q - 3.95), look.accent);
    final t = _ramp(q, 4.05, 4.3);
    if (t > 0) {
      final down = 7 * math.min(1.0, t * 2.5);
      final way = Path()
        ..moveTo(ox - 10, y + 69)
        ..lineTo(ox - 10 + down, y + 69 + down);
      if (t > 0.4) {
        final on = (t - 0.4) / 0.6;
        way.lineTo(ox - 3 + 13 * on, y + 76 - 15 * on);
      }
      canvas.drawPath(way, stroke(_white, 4.2));
    }
    final titled = fitted(s._b, 30, 650, card.width - pad * 2 - 66);
    final way = flip ? 1 : -1;
    put(s._b, side(pad + 64), y + 79, titled, 650, ink, side: way);
    for (final (i, note) in notes.indexed) {
      put(note, side(pad), y + 135 + i * 29, 21, 400, _grey, side: way);
    }
  }

  void selected(StoryScene s, double q, double end) {
    backdrop(q + 1, veil: 0.5);
    final text = s._a;
    if (text.trim().isEmpty) return;
    final size = fitted(text, wide ? 84 : 66, 500, W * 0.8);
    final long = lineOf(text, size, 500).wide;
    final flip = _fromRight(text);
    // Pulled open from the side the reading begins on.
    final open = _inOut(_ramp(q, 0.35, 1.15));
    final pad = size * 0.32;
    final w = (long + pad * 2) * open, h = size * 1.5;
    final x = flip ? W / 2 + long / 2 + pad - w : W / 2 - long / 2 - pad;
    if (open > 0) {
      canvas.drawRRect(
        box(x, H / 2 - h / 2, w, h, h * 0.36),
        Paint()
          ..shader = ui.Gradient.linear(
            Offset(W / 2 - long / 2, 0),
            Offset(W / 2 + long / 2, 0),
            [
              for (var i = 0; i <= 6; i++)
                see(run(i / 6 * 0.7 - q * 0.12), 0.62),
            ],
            [for (var i = 0; i <= 6; i++) i / 6],
          ),
      );
    }
    line(text, W / 2, H / 2, size, (i, p, n) {
      final late = 0.02 + i / n * 0.4;
      final come = _out(_ramp(q, late, late + 0.3));
      return _Look(
        sx: come,
        dx: -(1 - come) * p.w * 0.4,
        dy: (1 - come) * 16,
        alpha: come,
        color: _white,
      );
    });
    if (open > 0) {
      // The two drops under a selection.
      final r = size * 0.17 * _spring(q - 0.3);
      for (final side in [-1, 1]) {
        final hx = (side < 0 ? x + 4 : x + w - 4) + side * r * 0.35;
        final hy = H / 2 + h / 2 + r * 0.75;
        canvas.drawPath(
          Path()
            ..addOval(Rect.fromCircle(center: Offset(hx, hy), radius: r))
            ..addRect(
              Rect.fromPoints(Offset(hx, hy), Offset(hx - side * r, hy - r)),
            ),
          fill(look.accent),
        );
      }
      final hand = 11 * (1 - _ramp(q, 1.1, 1.35)) * _ramp(q, 0.3, 0.45);
      spark(flip ? x : x + w, H / 2, hand, q);
    }
    final last = _ramp(q, end - 0.12, end);
    if (last > 0) {
      canvas.drawRect(Offset.zero & Size(W, H), fill(look.deep, last * 0.5));
    }
  }

  void remind(StoryScene s, double q, double end) {
    backdrop(q + 5, veil: 0.4);
    final alerts = s._alerts.take(4).toList();
    final text = s._a;
    final w = math.min(640.0, W - 72);
    const h = 118.0, gap = 18.0;
    final size = text.isEmpty
        ? 0.0
        : fitted(text, wide ? 62 : 56, 500, W * 0.86);
    final all = alerts.length * (h + gap) - gap + size * 1.9;
    canvas
      ..save()
      ..translate(W / 2, H / 2)
      // On a low stage everything gets a little smaller.
      ..scale(math.min(1, H * 0.88 / math.max(1, all)));
    final top = -all / 2;
    line(text, 0, top + size * 0.5, size, (i, _, _) {
      final late = 0.05 + i * 0.022;
      return _Look(
        dy: (1 - _spring(q - late)) * 40,
        alpha: _ramp(q, late, late + 0.12),
        color: _white,
      );
    });
    for (final (i, alert) in alerts.indexed) {
      final since = q - _alertAt(i, alerts.length, end);
      if (since <= 0) continue;
      final come = _spring(since);
      final y = top + size * 1.9 + i * (h + gap) - (1 - come) * 130;
      faint(_ramp(since, 0, 0.16), () {
        canvas
          ..save()
          ..translate(0, y + h / 2)
          ..scale(0.9 + 0.1 * come)
          ..translate(0, -h / 2);
        bell(alert, since, w, h);
        canvas.restore();
      });
    }
    canvas.restore();
  }

  void bell(StoryAlert alert, double since, double w, double h) {
    final flip = _fromRight(alert.title);
    final from = flip ? 1 : -1;
    double side(double at) => flip ? w / 2 - at : at - w / 2;
    shade(-w / 2, 0, w, h, 30, 34, 0.22);
    fillBox(-w / 2, 0, w, h, 30, _white, 0.97);
    // A ring goes out from the logo, as from a bell.
    for (final late in const [0.0, 0.22]) {
      final wave = _ramp(since, 0.08 + late, 0.8 + late);
      if (wave <= 0 || wave >= 1) continue;
      canvas.drawCircle(
        Offset(side(62), h / 2),
        32 + 34 * _out(wave),
        stroke(look.accent, 3, (1 - wave) * 0.6),
      );
    }
    fillBox(side(62) - 34, h / 2 - 34, 68, 68, 19, const Color(0xFFF1F4F6));
    canvas
      ..save()
      ..translate(side(62), h / 2)
      ..rotate(math.sin(since * 26) * 0.24 * math.exp(-since * 3.4));
    mark(0, 0, 40);
    canvas.restore();
    final time = alert.time.isEmpty ? 0.0 : widthOf(alert.time, 17, 400) + 14;
    put(
      alert.title,
      side(116),
      alert.note.isEmpty ? h / 2 + 8 : h / 2 - 6,
      24,
      600,
      ink,
      side: from,
      room: w - 146 - time,
    );
    put(
      alert.note,
      side(116),
      h / 2 + 25,
      19,
      400,
      const Color(0xFF626975),
      side: from,
      room: w - 146,
    );
    put(alert.time, side(w - 30), h / 2 - 7, 17, 400, _grey, side: -from);
  }

  void closing(StoryScene s, double q) {
    plain();
    final cx = W / 2, cy = H * (wide ? 0.4 : 0.42);
    final r = math.min(W, H) * 0.0165;
    // The heart, from the notch round to the notch.
    Offset heart(double at) {
      final a = at * _tau;
      return Offset(
        cx + r * 16 * _pow(math.sin(a), 3),
        cy -
            r *
                (13 * math.cos(a) -
                    5 * math.cos(2 * a) -
                    2 * math.cos(3 * a) -
                    math.cos(4 * a)) -
            r * 1.5,
      );
    }

    final shrink = _inOut(_ramp(q, 1.6, 2));
    if (shrink < 1) {
      canvas
        ..save()
        ..translate(cx, cy)
        ..scale((1 + 0.07 * _heartbeat(q, 1.22)) * (1 - shrink))
        ..translate(-cx, -cy);
      final drawn = _inOut(_ramp(q, 0, 1.1));
      ribbon(heart, 0, drawn, (at) => 26 + 8 * math.sin(at * 9 + q), q * 0.25);
      final hand = heart(drawn);
      spark(hand.dx, hand.dy, 12 * (1 - _ramp(q, 1, 1.2)), q);
      canvas.restore();
    }
    mark(cx, cy, 132 * _spring(q - 1.82));
    final burst = _ramp(q, 1.86, 2.5);
    if (burst > 0 && burst < 1) {
      for (var i = 0; i < 10; i++) {
        final a = i / 10 * _tau + 0.3, far = 80 + 90 * _out(burst);
        dot(
          cx + math.cos(a) * far,
          cy + math.sin(a) * far,
          6 * (1 - burst),
          run(i / 10),
        );
      }
    }
    final text = s._a;
    final size = text.isEmpty
        ? 0.0
        : fitted(text, wide ? 58 : 50, 500, W * 0.88);
    final ty = cy + 66 + (wide ? 92 : 96);
    line(text, cx, ty, size, (i, p, n) {
      final late = 2.05 + i / n * 0.5;
      return _Look(
        dy: (1 - _spring(q - late)) * 34,
        alpha: _ramp(q, late, late + 0.16),
        color: settle(cx + p.x, q, _ramp(q, late + 0.25, late + 1), ink),
      );
    });
    final come = _out(_ramp(q, 2.8, 3.2));
    faint(come, () {
      final below = text.isEmpty ? 0 : size * 0.5 + 42;
      put(s._b, cx, ty + below + (1 - come) * 12, 25, 400, _grey, side: 0);
    });
  }
}

/// When each reminder comes in.
double _alertAt(int i, int count, double end) =>
    0.55 + i * math.min(0.85, (end - 1.6) / math.max<int>(1, count));

/* ---------------------------------- sound --------------------------------- */

/// The sound of a film, as a WAV file: 16 bits, two channels, 44100 a second.
/// A heartbeat, soft bells, a warm tone below and the small sounds of what happens on
/// screen. None of it is a recording: every note is worked out in code, so there
/// is nothing to load and nothing to license.
Uint8List storySound({
  List<StoryScene> scenes = healnoteStory,
  double bpm = 100,
  double music = 0.7,
  double volume = 0.85,
}) {
  final (placed, duration) = _place(scenes, bpm);
  return _mixDown(
    _cues(placed, math.max(20.0, bpm), music),
    duration,
    _clamp(volume),
  );
}

Uint8List _soundOf((List<StoryScene>, double, double, double) of) =>
    storySound(scenes: of.$1, bpm: of.$2, music: of.$3, volume: of.$4);

enum _Sound {
  // How long each rings, in seconds, and how much goes into the room around it.
  pad(4.2, 0.4),
  heart(0.34, 0.12),
  whoosh(0.62, 0.25),
  pop(0.13, 0.2),
  pen(0.5, 0.12),
  bell(2.2, 0.45),
  tick(0.09, 0.22),
  glow(1.5, 0.6),
  low(1.1, 0.2);

  const _Sound(this.length, this.room);
  final double length, room;
}

/// The moment, the sound, how loud, from -1 (left) to 1 (right), and how high.
typedef _Hit = (double, _Sound, double, double, double);
_Hit _hit(
  double at,
  _Sound sound, [
  double gain = 1,
  double pan = 0,
  double pitch = 1,
]) => (at, sound, gain, pan, pitch);
double _note(num half) => _pow(2, half / 12);

/// What is heard in each scene, in seconds at its usual length.
List<_Hit> _hits(StoryScene s) {
  final end = s._kind.span;
  switch (s._kind) {
    case _Kind.logo:
      return [
        _hit(0, _Sound.glow, 0.6),
        _hit(0.36, _Sound.heart),
        _hit(0.56, _Sound.heart, 0.7, 0, 1.15),
      ];
    case _Kind.title:
      return [
        for (var i = 0; i < _pieces(s._a).length; i++)
          _hit(
            i * 0.035,
            _Sound.pop,
            0.5,
            i.isOdd ? 0.3 : -0.3,
            0.7 + i * 0.09,
          ),
        _hit(0.95, _Sound.whoosh, 0.5, -0.2, 1.1),
        _hit(1.3, _Sound.glow, 0.7, 0.2, 1.5),
        _hit(2.85, _Sound.tick, 0.5, 0.4, 1.3),
      ];
    case _Kind.words:
      final n = s._a.trim().split(RegExp(r'\s+')).length;
      return [
        for (var i = 0; i < n; i++)
          _hit(
            i * math.min(0.3, (end - 0.7) / n),
            _Sound.tick,
            0.45,
            i % 3 * 0.2 - 0.2,
            1 + i % 4 * 0.12,
          ),
      ];
    case _Kind.wall:
      return [
        _hit(0, _Sound.low, 0.6),
        _hit(0, _Sound.whoosh, 0.45, 0, 1.3),
        _hit(end - 0.42, _Sound.whoosh, 0.85, 0, 0.75),
      ];
    case _Kind.ask:
      return [
        _hit(0.05, _Sound.low, 0.5),
        _hit(0.12, _Sound.whoosh, 0.6, 0.5, 0.9),
        _hit(0.7, _Sound.whoosh, 0.35, -0.5, 1.3),
        _hit(0.85, _Sound.pop, 0.45, -0.5, 0.9),
        if (s._b.isNotEmpty) _hit(1.1, _Sound.pop, 0.45, 0.5, 1.1),
        _hit(end - 0.8, _Sound.glow, 0.55),
      ];
    case _Kind.act:
      return [
        _hit(0, _Sound.whoosh, 0.8, 0.2, 0.8),
        _hit(0.9, _Sound.whoosh, 0.35, 0.6, 1.4),
        _hit(1.45, _Sound.glow, 0.5, 0.4),
        if (s._gesture == StoryGesture.tap)
          _hit(2.4, _Sound.tick, 1, 0.4, 0.8)
        else ...[
          _hit(1.75, _Sound.pen, 0.75, 0.3),
          _hit(2.2, _Sound.pen, 0.75, 0.5, 1.15),
        ],
        _hit(3, _Sound.whoosh, 0.3, 0.4, 1.7),
        _hit(3.24, _Sound.tick, 0.7, 0.4),
        if (s._b.isNotEmpty) ...[
          _hit(3.95, _Sound.bell, 0.6, 0.35),
          _hit(4.1, _Sound.bell, 0.75, 0.35, _note(5)),
        ],
      ];
    case _Kind.mark:
      return [
        _hit(0.3, _Sound.pen, 0.55, -0.3, 0.9),
        _hit(0.6, _Sound.pen, 0.45, 0.3, 1.1),
        _hit(1.15, _Sound.tick, 0.7, 0.4, 1.2),
      ];
    case _Kind.remind:
      final n = math.min<int>(4, s._alerts.length);
      return [
        for (var i = 0; i < n; i++) ...[
          _hit(_alertAt(i, n, end), _Sound.pop, 0.4, 0, 0.7),
          _hit(
            _alertAt(i, n, end) + 0.04,
            _Sound.bell,
            0.85,
            -0.2,
            _note(const [-7, -5, -3, 0][i]),
          ),
          _hit(
            _alertAt(i, n, end) + 0.2,
            _Sound.bell,
            0.7,
            0.2,
            _note(const [0, 2, 5, 9][i]),
          ),
        ],
      ];
    case _Kind.end:
      return [
        _hit(0, _Sound.pen, 0.5, -0.3, 0.8),
        _hit(0.5, _Sound.pen, 0.45, 0.3, 0.95),
        _hit(1.16, _Sound.heart, 1.2),
        _hit(1.36, _Sound.heart, 0.85, 0, 1.15),
        _hit(1.84, _Sound.bell, 0.6, -0.2, _note(-7)),
        _hit(1.9, _Sound.bell, 0.6, 0.2),
        if (s._a.isNotEmpty) _hit(2.05, _Sound.glow, 0.8),
      ];
  }
}

/// Four soft chords, a bar each: home, a little sadder, open, hopeful. In half
/// steps from the D below middle C.
const _chords = [
  [0, 7, 12],
  [-3, 4, 9],
  [-7, 5, 9],
  [-5, 7, 11],
];

/// How full the tone below is in each scene: it opens quietly, swells at the wall,
/// holds its breath at the selected line, and comes home at the end.
double _swell(_Kind kind) => switch (kind) {
  _Kind.logo => 0.4,
  _Kind.title => 0.6,
  _Kind.words => 0.75,
  _Kind.wall => 1.15,
  _Kind.ask => 0.8,
  _Kind.act => 1,
  _Kind.mark => 0.45,
  _Kind.remind => 0.85,
  _Kind.end => 1,
};

/// Every sound of a film, in ms from the start. [music] is how loud the
/// warm tone below is.
List<_Hit> _cues(List<_Placed> placed, double bpm, double music) {
  final cues = <_Hit>[
    for (final (:scene, :start, :ms) in placed)
      for (final (q, sound, gain, pan, pitch) in _hits(scene))
        (start + q / scene._kind.span * ms, sound, gain, pan, pitch),
  ];
  if (music <= 0 || placed.isEmpty) return cues;
  final beat = 60000 / bpm;
  void add(double at, _Sound sound, double gain, num half, [double pan = 0]) =>
      cues.add((at, sound, gain * music, pan, _note(half)));
  final last = placed.last;
  final home = last.scene._kind == _Kind.end;
  final closing = home
      ? last.start + 1.84 / _Kind.end.span * last.ms
      : last.start + last.ms;
  for (var bar = 0; bar * beat * 4 < closing - beat; bar++) {
    final at = bar * beat * 4;
    final full = _swell(placed.lastWhere((p) => at >= p.start - 1).scene._kind);
    for (final half in _chords[bar % 4]) {
      add(at, _Sound.pad, 0.55 * full, half, half.isOdd ? 0.3 : -0.3);
    }
  }
  // Home again.
  if (home) {
    for (final half in const [0, 7, 16]) {
      add(closing, _Sound.pad, 0.7, half);
    }
  }
  return cues;
}

const _rate = 44100;

double _tanh(double x) {
  final e = math.exp(2 * x.clamp(-18.0, 18.0));
  return (e - 1) / (e + 1);
}

Float64List _voice(_Sound sound, double p) {
  final samples = Float64List((sound.length * _rate).ceil());
  var seed = 9001;
  double noise() {
    seed = (seed * 1664525 + 1013904223) % 0x100000000;
    return seed / 2147483648 - 1;
  }

  var low = 0.0, band = 0.0, phase = 0.0;

  /// Only the part of the noise around one frequency.
  double around(double input, double hz, double narrow) {
    final f = 2 * math.sin(math.pi * math.min(0.16, hz / _rate));
    low += f * band;
    band += f * (input - low - narrow * band);
    return band;
  }

  double tone(double hz) => math.sin(phase += _tau * hz / _rate);
  double wave(double hz, double t) => math.sin(_tau * hz * t);
  double ring(double t, double hz, double fade) =>
      hz > 16000 ? 0 : wave(hz, t) * math.exp(-t * fade);
  double hump(double t) => math.sin(math.pi * math.min(1, t / sound.length));

  double at(double t) {
    switch (sound) {
      case _Sound.pad:
        final hz = 146.83 * p;
        return _pow(math.max(0, hump(t)), 1.2) *
            0.2 *
            (wave(hz, t) +
                0.7 * wave(hz * 1.0035, t) +
                0.35 * math.sin(_tau * hz * 2 * t + math.sin(t * 2.2) * 0.6) +
                0.12 * wave(hz * 3.002, t));
      case _Sound.heart:
        return tone(p * (44 + 46 * math.exp(-t * 34))) *
            math.exp(-t * 15) *
            math.min(1, t * 320) *
            1.15;
      case _Sound.whoosh:
        final x = math.min(1.0, t / sound.length);
        final open = _pow(math.sin(math.pi * x), 2);
        around(noise(), p * (200 + 1300 * open), 0.8);
        return low * _pow(math.sin(math.pi * _pow(x, 0.85)), 2) * 0.7;
      case _Sound.pop:
        return tone(p * (290 + 480 * (1 - math.exp(-t * 55)))) *
            math.exp(-t * 40) *
            math.min(1, t * 900) *
            0.7;
      case _Sound.pen:
        return around(noise(), p * (1900 + 600 * math.sin(t * 31)), 0.5) *
            (0.55 + 0.45 * math.sin(t * 27)) *
            hump(t) *
            0.2;
      case _Sound.bell:
        final hz = 880 * p;
        return (ring(t, hz, 2.6) +
                0.45 * ring(t, hz * 2, 4.2) +
                0.2 * ring(t, hz * 3.01, 7) +
                0.1 * ring(t, hz * 5.4, 15)) *
            math.min(1, t * 700) *
            0.3;
      case _Sound.tick:
        return (ring(t, 1150 * p, 80) * 0.45 + ring(t, 1720 * p, 110) * 0.25) *
            math.min(1, t * 2500);
      // Four notes that open one after another.
      case _Sound.glow:
        var sum = 0.0;
        const notes = [587.33, 880.0, 1174.66, 1479.98];
        for (var i = 0; i < 4; i++) {
          final since = t - i * 0.07;
          if (since < 0) break;
          sum += ring(since, notes[i] * p, 3.6) * math.min(1, since * 60) * 0.1;
        }
        return sum;
      case _Sound.low:
        return _tanh(tone(p * (48 + 34 * math.exp(-t * 9))) * 1.2) *
            math.exp(-t * 3.6) *
            math.min(1, t * 90) *
            0.7;
    }
  }

  final last = samples.length - 1;
  for (var i = 0; i <= last; i++) {
    // The last moment fades out, so nothing ends with a tick.
    samples[i] = at(i / _rate) * math.min(1, (last - i) / 900);
  }
  return samples;
}

/// A small, warm room.
Float64List _room(Float64List send, int spread) {
  final heard = Float64List(send.length);
  for (final (size, back) in const [
    (1557, 0.8),
    (1617, 0.79),
    (1491, 0.81),
    (1422, 0.82),
  ]) {
    final line = Float64List(size * 2 + spread);
    var at = 0;
    var dull = 0.0;
    for (var i = 0; i < send.length; i++) {
      final was = line[at];
      // The echo loses its brightness each time round.
      dull = was * 0.62 + dull * 0.38;
      line[at] = send[i] + dull * back;
      heard[i] += was * 0.25;
      if (++at == line.length) at = 0;
    }
  }
  for (final size in [225 + spread, 556 + spread]) {
    final line = Float64List(size);
    var at = 0;
    for (var i = 0; i < heard.length; i++) {
      final was = line[at], now = heard[i];
      line[at] = now + was * 0.5;
      heard[i] = was - now * 0.5;
      if (++at == size) at = 0;
    }
  }
  return heard;
}

Uint8List _mixDown(List<_Hit> cues, double duration, double volume) {
  final length = math.max<int>(1, (duration / 1000 * _rate).round());
  final left = Float64List(length), right = Float64List(length);
  final send = Float64List(length);
  final made = <(_Sound, double), Float64List>{};
  for (final (at, sound, gain, pan, exact) in cues) {
    final pitch = (exact * 10000).round() / 10000;
    final voice = made[(sound, pitch)] ??= _voice(sound, pitch);
    final from = math.max<int>(0, (at / 1000 * _rate).round());
    // Equal loudness from left to right.
    final angle = (pan + 1) * math.pi / 4;
    final l = math.cos(angle) * gain * 0.62, r = math.sin(angle) * gain * 0.62;
    final wet = gain * sound.room * 0.62;
    final count = math.min(voice.length, length - from);
    for (var i = 0; i < count; i++) {
      left[from + i] += voice[i] * l;
      right[from + i] += voice[i] * r;
      send[from + i] += voice[i] * wet;
    }
  }
  final wetLeft = _room(send, 0), wetRight = _room(send, 23);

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
  // Rounds off the peaks instead of cutting them. The last half second fades, so
  // the end is never cut.
  for (var i = 0; i < length; i++) {
    final g =
        math.min(1, (length - 1 - i) / (_rate * 0.5)) * volume * 0.9 * 32767;
    int sample(double dry, double wet) =>
        (_tanh((dry + wet * 0.55) * 2.1) * g).round();
    bytes
      ..setInt16(44 + i * 4, sample(left[i], wetLeft[i]), Endian.little)
      ..setInt16(46 + i * 4, sample(right[i], wetRight[i]), Endian.little);
  }
  return bytes.buffer.asUint8List();
}
