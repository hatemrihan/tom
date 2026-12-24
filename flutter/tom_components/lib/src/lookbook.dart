import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';

/// One piece of a [Lookbook].
class LookbookItem {
  const LookbookItem({
    required this.picture,
    required this.name,
    this.note,
    this.onView,
  });

  /// Give an [Image] `fit: BoxFit.cover`. A film or any other widget works too.
  final Widget picture;
  final String name;

  /// One more word about it: its type, its price.
  final String? note;

  /// Called by its link, which shows when it is open. No link without it.
  final VoidCallback? onView;
}

/// A collection as a row of small numbered pictures. The one you choose grows
/// into a tall column at the side, the others line up above and below it, and
/// the words move to their new places.
///
/// Tap a picture to open it, tap it again for the next one, or drag the column.
class Lookbook extends StatefulWidget {
  const Lookbook({
    super.key,
    required this.items,
    this.name = '',
    this.title = '',
    this.text = '',
    this.links = const [],
    this.actions = const [],
    this.onLink,
    this.facts = const [],
    this.footer = const [],
    this.nameLabel = 'Piece',
    this.noteLabel = 'Type',
    this.viewLabel = 'View',
    this.closeLabel = 'Index',
    this.countLabel = 'N.',
    this.color = const Color(0xFFF6F6F6),
    this.onColor = const Color(0xFF1B1B1B),
    this.font,
    this.nameFont,
    this.textSize = 1,
    this.nameSize = 1,
    this.pictureSize = 1,
    this.margin = 1,
    this.radius = 0,
    this.play = false,
    this.pick = 1,
    this.views = 3,
    this.enter = const Duration(milliseconds: 1500),
    this.look = const Duration(milliseconds: 900),
    this.open = const Duration(milliseconds: 1400),
    this.hold = const Duration(milliseconds: 900),
    this.move = const Duration(milliseconds: 1000),
    this.close = const Duration(milliseconds: 1300),
    this.leave = const Duration(milliseconds: 900),
    this.rest = const Duration(milliseconds: 200),
  });

  final List<LookbookItem> items;

  /// The big word in the corner when a picture is open. A long one is made to
  /// fit.
  final String name;

  /// The line that moves along when a picture opens.
  final String title;

  /// A few words under it.
  final String text;

  /// Top left, and top right.
  final List<String> links;
  final List<String> actions;

  /// Called with the word that was tapped, for [links] and [actions].
  final ValueChanged<String>? onLink;

  /// Pairs of a label and a value, shown when a picture is open.
  final List<(String, String)> facts;

  /// The line at the bottom.
  final List<String> footer;

  final String nameLabel;
  final String noteLabel;
  final String viewLabel;
  final String closeLabel;
  final String countLabel;

  /// Colour of the background, and of the words.
  final Color color;
  final Color onColor;

  /// Font of the small words. The device's own monospace when left out.
  final String? font;

  /// Font of the big word. The app's own, bold, when left out.
  final String? nameFont;

  /// Size of the small words and of the big one. 1 is as designed.
  final double textSize;
  final double nameSize;

  /// Width of the open picture. 1 is as designed.
  final double pictureSize;

  /// Space around everything. 1 is as designed.
  final double margin;

  /// Roundness of the pictures.
  final double radius;

  /// Show itself round and round, until someone touches it.
  final bool play;

  /// The picture it opens then, counted from 0, and how many it goes through.
  final int pick;
  final int views;

  /// How long the pictures take to arrive.
  final Duration enter;

  /// How long the row stands still.
  final Duration look;

  /// How long a picture takes to open.
  final Duration open;

  /// How long each open picture stands still.
  final Duration hold;

  /// How long it takes to go to the next.
  final Duration move;

  /// How long it takes to close.
  final Duration close;

  /// How long everything takes to go.
  final Duration leave;

  /// How long it stays empty at the end.
  final Duration rest;

  @override
  State<Lookbook> createState() => _LookbookState();
}

/// Everything that is needed to draw one moment.
class _Pose {
  const _Pose(this.enter, this.leave, this.open, this.at);

  /// How far it has arrived, and gone, from 0 to 1.
  final double enter;
  final double leave;

  /// 0 is the row, 1 is one picture open.
  final double open;

  /// The picture that is open. Between two while it moves.
  final double at;
}

/// For things that travel, and for things that arrive.
const _travel = Cubic(0.72, 0, 0.12, 1);
const _arrive = Cubic(0.16, 1, 0.3, 1);

/// Shapes of a picture, width to height: in the row, and open.
const _small = 0.845;
const _large = 0.77;

/// About how wide a small letter is, in ems.
const _letter = 0.62;

double _mix(double a, double b, double p) => a + (b - a) * p;

/// How far along something is that begins at [from] and takes [length].
double _part(double p, double from, double length) =>
    ((p - from) / length).clamp(0.0, 1.0);

String _two(int n) => '$n'.padLeft(2, '0');

/// Letters that join must stay together.
final _joined = RegExp('[\u0590-\u08ff\ufb1d-\ufefc]');

class _LookbookState extends State<Lookbook>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  final _focus = FocusNode(debugLabel: 'Lookbook');
  Duration _last = Duration.zero;
  double _clock = 0;
  bool _still = false;
  bool _touched = false;
  int? _over;
  _Pose _pose = const _Pose(0, 0, 0, 0);
  double _toOpen = 0;
  double _toAt = 0;

  static double _ms(Duration d) => math.max(1, d.inMicroseconds / 1000);

  int get _count => widget.items.length;
  bool get _filming => widget.play && !_touched;
  int get _first => widget.pick.clamp(0, math.max(0, _count - 1));
  int get _shown => widget.views.clamp(1, math.max(1, _count - _first));

  double get _openAt => _ms(widget.enter) + _ms(widget.look);
  double get _openedAt => _openAt + _ms(widget.open);
  double get _step => _ms(widget.move) + _ms(widget.hold);
  double get _closeAt => _openedAt + _ms(widget.hold) + (_shown - 1) * _step;
  double get _leaveAt => _closeAt + _ms(widget.close) + _ms(widget.look);
  double get _total => _leaveAt + _ms(widget.leave) + _ms(widget.rest);

  _Pose _film(double t) {
    var at = _first.toDouble();
    for (var i = 0; i < _shown - 1; i++) {
      at += _travel.transform(
        _part(t, _openedAt + _ms(widget.hold) + i * _step, _ms(widget.move)),
      );
    }
    return _Pose(
      _part(t, 0, _ms(widget.enter)),
      _part(t, _leaveAt, _ms(widget.leave)),
      t < _closeAt
          ? _part(t, _openAt, _ms(widget.open))
          : 1 - _part(t, _closeAt, _ms(widget.close)),
      at,
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.disableAnimationsOf(context);
    _wake();
  }

  @override
  void didUpdateWidget(Lookbook old) {
    super.didUpdateWidget(old);
    _toAt = _toAt.clamp(0, math.max(0, _count - 1)).toDouble();
    _wake();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _focus.dispose();
    super.dispose();
  }

  /// It moves while there is somewhere to go, and rests the rest of the time.
  /// With animations turned off it goes there at once.
  void _wake() {
    if (_still) {
      _ticker.stop();
      _pose = _filming
          ? _Pose(1, 0, 1, _first.toDouble())
          : _Pose(1, 0, _toOpen, _toAt);
    } else if (!_ticker.isActive) {
      _last = Duration.zero;
      _ticker.start();
    }
  }

  void _tick(Duration now) {
    final passed = math.min(100.0, (now - _last).inMicroseconds / 1000);
    _last = now;
    setState(() {
      if (_filming) {
        _clock = (_clock + passed) % _total;
        _pose = _film(_clock);
        return;
      }
      final p = _pose;
      final gap = _toAt - p.at;
      _pose = _Pose(
        math.min(1, p.enter + passed / _ms(widget.enter)),
        math.max(0, p.leave - passed / 400),
        _toOpen > p.open
            ? math.min(_toOpen, p.open + passed / _ms(widget.open))
            : math.max(_toOpen, p.open - passed / _ms(widget.close)),
        gap.abs() < 0.0005
            ? _toAt
            : p.at + gap * (1 - math.exp(-passed / _ms(widget.move) * 7)),
      );
      final done =
          _pose.enter == 1 &&
          _pose.leave == 0 &&
          _pose.open == _toOpen &&
          _pose.at == _toAt;
      if (done) _ticker.stop();
    });
  }

  /// Where it is heading. While the film plays, that is where the film is.
  (bool, double) get _heading => _filming
      ? (_pose.open > 0.5, _pose.at.roundToDouble())
      : (_toOpen == 1, _toAt);

  void _go({required bool open, required double at}) => setState(() {
    // From the row it opens where it is, without travelling through the others.
    if (_pose.open == 0) _pose = _Pose(_pose.enter, _pose.leave, 0, at);
    _toOpen = open ? 1 : 0;
    _toAt = at;
    _touched = true;
    _wake();
  });

  void _choose(int i) {
    final (open, at) = _heading;
    _focus.requestFocus();
    _go(open: true, at: open && at.round() == i ? (i + 1.0) % _count : i + 0.0);
  }

  /// Follows the wheel or a finger. False when there is nothing further.
  bool _pull(double by) {
    final (open, at) = _heading;
    final next = (at + by).clamp(0.0, _count - 1.0);
    if (!open || next == at) return false;
    _go(open: true, at: next);
    return true;
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    final (open, at) = _heading;
    if (event is KeyUpEvent || !open) return KeyEventResult.ignored;
    final by = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowDown => 1,
      LogicalKeyboardKey.arrowUp => -1,
      _ => 0,
    };
    if (by != 0) {
      _go(open: true, at: (at.round() + by).clamp(0, _count - 1).toDouble());
    } else if (event.logicalKey == LogicalKeyboardKey.escape) {
      _go(open: false, at: at);
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) => Focus(
    focusNode: _focus,
    onKeyEvent: _key,
    child: ClipRect(
      child: ColoredBox(
        color: widget.color,
        child: LayoutBuilder(
          builder: (context, box) => _count == 0 || box.biggest.isEmpty
              ? const SizedBox.expand()
              : _draw(
                  context,
                  _Plan(box.biggest, _count, widget),
                  Directionality.of(context) == TextDirection.rtl,
                ),
        ),
      ),
    ),
  );

  Widget _draw(BuildContext context, _Plan b, bool rtl) {
    final now = _pose;
    final size = b.size;
    final m = b.m, line = b.line, mid = b.mid;
    final near = now.at.round().clamp(0, _count - 1);
    final opened = _travel.transform(now.open);
    final away = _travel.transform(_part(now.leave, 0, 0.75));

    // Words slide in from below (1) and out at the top (-1). They belong to
    // the row, to the open picture, or to both.
    double off(double come, double gone) => 1 - come * (1 + gone);
    double both(double k) =>
        off(_arrive.transform(_part(now.enter, k * 0.05, 0.55)), away);
    double inRow(double k) => off(
      _arrive.transform(_part(now.enter, k * 0.05, 0.55)),
      math.max(away, _travel.transform(_part(now.open, k * 0.03, 0.4))),
    );
    double inOpen(double k) =>
        off(_arrive.transform(_part(now.open, 0.48 + k * 0.045, 0.34)), away);

    final style = DefaultTextStyle.of(context).style.merge(
      TextStyle(
        fontFamily: widget.font ?? 'Geist Mono',
        fontFamilyFallback: const ['Menlo', 'Roboto Mono', 'monospace'],
        fontSize: b.fs,
        height: 1.4,
        letterSpacing: 0,
        fontWeight: FontWeight.w400,
        color: widget.onColor,
        decoration: TextDecoration.none,
        leadingDistribution: TextLeadingDistribution.even,
      ),
    );
    Widget words(String s, {bool wrap = false}) => Text(
      s.toUpperCase(),
      style: style,
      softWrap: wrap,
      textScaler: TextScaler.noScaling,
    );
    Widget row(Iterable<Widget> children, double gap) => Row(
      mainAxisSize: MainAxisSize.min,
      spacing: gap * b.fs,
      children: [...children],
    );
    Widget link(String s, VoidCallback? onTap) => onTap == null
        ? words(s)
        : MouseRegion(
            cursor: SystemMouseCursors.click,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onTap,
              child: words(s),
            ),
          );
    Iterable<Widget> menu(List<String> list) => list.map(
      (s) => link(s, widget.onLink == null ? null : () => widget.onLink!(s)),
    );
    Widget put(
      double off, {
      double? start,
      double? end,
      required double top,
      double? width,
      required Widget child,
    }) => PositionedDirectional(
      start: start,
      end: end,
      top: top,
      width: width,
      child: off.abs() >= 0.999
          ? const SizedBox.shrink()
          : ClipRect(
              child: FractionalTranslation(
                translation: Offset(0, off * 1.02),
                child: child,
              ),
            ),
    );

    // One line out of many. It rolls along with the pictures.
    Widget roll(List<String> lines) {
      final low = now.at.floor().clamp(0, _count - 1);
      final high = now.at.ceil().clamp(0, _count - 1);
      return ClipRect(
        child: SizedBox(
          height: line,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              Transform.translate(
                offset: Offset(0, (low - now.at) * line),
                child: words(lines[low]),
              ),
              if (high != low)
                Transform.translate(
                  offset: Offset(0, (high - now.at) * line),
                  child: ExcludeSemantics(child: words(lines[high])),
                ),
            ],
          ),
        ),
      );
    }

    // In a narrow frame a long line would run behind the pictures. What comes
    // after its first "/" steps aside.
    final space = b.largeX - mid - m;
    double seen(List<String> parts, int i) =>
        i > 0 && parts.join(' / ').length * b.fs * _letter > space
        ? 1 - _part(now.open, 0, 0.2)
        : 1;
    final title = widget.title.split(' / ');
    final titleTop = size.height * 0.312;
    final bottom = size.height - m - line;
    final notes = [for (final item in widget.items) item.note ?? ''];
    final fields = [
      (widget.nameLabel, [for (final item in widget.items) item.name]),
      if (notes.any((n) => n.isNotEmpty)) (widget.noteLabel, notes),
    ];
    final view = widget.items[near].onView;

    // Both menus must fit on one line. What doesn't is left out, the right one
    // first.
    final left = [...widget.links], right = [...widget.actions];
    double menuWidth() => [
      ...left,
      ...right,
    ].fold(0, (sum, s) => sum + (s.length * _letter + 2.4) * b.fs);
    while (menuWidth() > size.width - m * 2 && left.length + right.length > 2) {
      right.length > 1 ? right.removeAt(0) : left.removeLast();
    }

    final order = [for (var i = 0; i < _count; i++) i]
      ..sort((a, c) => (c - near).abs().compareTo((a - near).abs()));

    return Stack(
      fit: StackFit.expand,
      clipBehavior: Clip.none,
      children: [
        // The row at the top.
        put(
          b.tall ? inRow(0) : both(0),
          start: m,
          top: m,
          child: row(menu(left), 2.4),
        ),
        put(inRow(1), end: m, top: m, child: row(menu(right), 2.4)),
        put(
          inOpen(0),
          start: b.tall ? m : null,
          end: b.tall ? null : size.width - b.largeX + m,
          top: m,
          child: link(
            widget.closeLabel,
            () => _go(open: false, at: _heading.$2),
          ),
        ),

        // The words.
        put(
          both(1),
          start: _mix(m, mid, opened),
          top: _mix(size.height * 0.252, titleTop, opened),
          child: row([
            for (final (i, s) in title.indexed)
              Opacity(
                opacity: seen(title, i),
                child: words(i > 0 ? ' / $s' : s),
              ),
          ], 0),
        ),
        put(
          inRow(2),
          start: m,
          top: size.height * 0.252 + line * 2.2,
          width: b.textWidth,
          child: words(widget.text, wrap: true),
        ),
        for (final (i, (label, value)) in widget.facts.indexed)
          put(
            inOpen(1.0 + i),
            start: m,
            top: size.height * 0.2153 - (b.tall ? line : 0) + i * line * 3,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [words(label), words(value)],
            ),
          ),
        for (final (i, (label, values)) in fields.indexed)
          put(
            inOpen(2.0 + i),
            start: b.tall
                ? m
                : mid + i * math.max(size.width * 0.114, b.fs * 11),
            top: titleTop + line * 1.9 + (b.tall ? i * line * 2.8 : 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [words(label), roll(values)],
            ),
          ),
        put(
          inOpen(4),
          start: mid,
          top: size.height * 0.632,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              row([
                roll([for (var i = 1; i <= _count; i++) _two(i)]),
                words('(${_two(_count)})'),
              ], 0.6),
              if (view != null) ...[
                SizedBox(height: line),
                link('${widget.viewLabel} ↗', view),
              ],
            ],
          ),
        ),

        // The row at the bottom.
        put(
          both(3),
          start: _mix(m, mid, opened),
          top: bottom,
          child: row([
            for (final (i, s) in widget.footer.indexed)
              Opacity(
                opacity: seen(widget.footer, i),
                child: row([if (i > 0) words('/'), words(s)], 1.6),
              ),
          ], 1.6),
        ),
        put(
          inRow(4),
          end: m,
          top: bottom,
          child: row([
            words(widget.countLabel),
            words(_two(_over == null ? _count : _over! + 1)),
          ], 2),
        ),
        for (var i = 0; i < _count; i++)
          put(
            inRow(1 + i * 0.5),
            start: b.small(i).$1,
            top: b.small(i).$2 - line * 1.35,
            child: words(_two(i + 1)),
          ),

        if (widget.name.isNotEmpty && now.open > 0.4 && away < 1)
          _bigWord(b, style, (i, n) {
            final come = _part(now.open, 0.46 + i / n * 0.2, 0.34);
            return off(_arrive.transform(come), away) * 1.1;
          }),

        // The pictures, the nearest on top.
        for (final i in order)
          KeyedSubtree(key: ValueKey(i), child: _picture(b, i, near, rtl)),
      ],
    );
  }

  Widget _bigWord(_Plan b, TextStyle small, double Function(int, int) slide) {
    final whole = _joined.hasMatch(widget.name);
    final letters = whole ? [widget.name] : widget.name.characters.toList();
    final own = widget.nameFont != null;
    TextStyle style(double size) => TextStyle(
      fontFamily: widget.nameFont,
      fontWeight: own ? FontWeight.w400 : FontWeight.w800,
      fontSize: size,
      letterSpacing: own || whole ? 0 : size * -0.05,
      height: 1,
      color: widget.onColor,
      decoration: TextDecoration.none,
      leadingDistribution: TextLeadingDistribution.even,
    );
    final painter = TextPainter(
      text: TextSpan(text: widget.name, style: style(100)),
      textDirection: Directionality.of(context),
    )..layout();
    final wide = painter.width / 100;
    painter.dispose();
    final room = (b.tall ? b.largeX : b.mid) - b.m * 2;
    final size = wide > 0 ? math.min(b.name, room / wide) : b.name;
    return PositionedDirectional(
      start: b.m,
      bottom: b.tall ? b.m + b.line * 1.8 : b.m,
      child: Semantics(
        label: widget.name,
        excludeSemantics: true,
        child: ClipRect(
          child: Align(
            widthFactor: 1,
            heightFactor: whole ? 1.4 : 0.76,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (final (i, l) in letters.indexed)
                  FractionalTranslation(
                    translation: Offset(0, slide(i, letters.length)),
                    child: Text(
                      l,
                      style: style(size),
                      softWrap: false,
                      textScaler: TextScaler.noScaling,
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _picture(_Plan b, int i, int near, bool rtl) {
    final now = _pose;
    final furthest = math.max(1, math.max(near, _count - 1 - near));
    final lag = math.min(0.07, 0.34 / furthest);
    final p = _travel.transform(
      _part(now.open, (i - near).abs() * lag, 1 - furthest * lag),
    );
    final (sx, sy) = b.small(i);
    final w = _mix(b.smallWidth, b.largeWidth, p);
    final h = _mix(b.smallWidth / _small, b.largeHeight, p);
    final x = _mix(sx, b.largeX, p);
    final y = _mix(sy, b.m + (i - now.at) * (b.largeHeight + b.m), p);
    final step = 0.4 / math.max(1, _count - 1);
    final here = _arrive.transform(_part(now.enter, 0.12 + i * step, 0.48));
    final gone = _travel.transform(_part(now.leave, i * step * 0.8, 0.68));
    if (y > b.size.height || y + h < 0 || here <= 0 || gone >= 1) {
      return const SizedBox.shrink();
    }
    // Laid out at its largest and scaled down from there, so it moves smoothly
    // and stays sharp.
    final scale = w / b.largeWidth;
    final full = b.largeHeight * scale;
    final cut = (1 - h / full) / 2;
    final dim = _over != null && _over != i && now.open == 0;
    final open = _heading.$1;
    return Positioned(
      left: 0,
      top: 0,
      width: b.largeWidth,
      height: b.largeHeight,
      child: Transform(
        transform: Matrix4.identity()
          ..setEntry(0, 0, scale)
          ..setEntry(1, 1, scale)
          ..setEntry(0, 3, rtl ? b.size.width - x - w : x)
          ..setEntry(1, 3, y - cut * full),
        filterQuality: FilterQuality.medium,
        child: ClipRRect(
          clipper: _Window(
            cut + (1 - cut * 2) * gone,
            cut + (1 - cut * 2) * (1 - here),
            widget.radius / scale,
          ),
          child: Semantics(
            button: true,
            label: widget.items[i].name,
            child: MouseRegion(
              cursor: SystemMouseCursors.click,
              onEnter: (_) => setState(() => _over = i),
              onExit: (_) => setState(() => _over = null),
              child: Listener(
                onPointerSignal: !open
                    ? null
                    : (event) {
                        if (event is! PointerScrollEvent) return;
                        GestureBinding.instance.pointerSignalResolver.register(
                          event,
                          (_) => _wheel(event.scrollDelta.dy / b.reach),
                        );
                      },
                child: GestureDetector(
                  onTap: () => _choose(i),
                  onVerticalDragUpdate: !open
                      ? null
                      : (d) => _pull(-d.delta.dy * scale / b.reach),
                  onVerticalDragEnd: !open
                      ? null
                      : (d) => _settle(-(d.primaryVelocity ?? 0)),
                  child: AnimatedOpacity(
                    opacity: dim ? 0.35 : 1,
                    duration: const Duration(milliseconds: 300),
                    child: Transform.scale(
                      scale: 1.18 - 0.18 * here + 0.1 * gone,
                      child: SizedBox.expand(child: widget.items[i].picture),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  int _wheels = 0;
  Future<void> _wheel(double by) async {
    if (!_pull(by)) return;
    final mine = ++_wheels;
    await Future<void>.delayed(const Duration(milliseconds: 140));
    if (mounted && mine == _wheels) _settle(by);
  }

  /// Comes to rest on a whole picture, in the direction it was going.
  void _settle(double way) {
    final (open, at) = _heading;
    if (!open) return;
    final to = way == 0
        ? at.round()
        : way > 0
        ? (at - 0.12).ceil()
        : (at + 0.12).floor();
    _go(open: true, at: to.clamp(0, _count - 1).toDouble());
  }
}

/// What shows of a picture: a part of it is cut off at the top and the bottom.
class _Window extends CustomClipper<RRect> {
  const _Window(this.top, this.bottom, this.radius);

  final double top;
  final double bottom;
  final double radius;

  @override
  RRect getClip(Size size) => RRect.fromLTRBR(
    0,
    size.height * top,
    size.width,
    math.max(size.height * top, size.height * (1 - bottom)),
    Radius.circular(radius),
  );

  @override
  bool shouldReclip(_Window old) =>
      old.top != top || old.bottom != bottom || old.radius != radius;
}

/// Where everything goes in a frame of this size.
class _Plan {
  factory _Plan(Size size, int count, Lookbook look) {
    final shape = size.width / size.height;
    final tall = shape < 0.95;
    final edge = math.sqrt(size.width * size.height);
    final m = edge * 0.017 * look.margin;
    final fs =
        math.max(9.0, edge * (0.0122 + 0.0035 * (1.5 - shape).clamp(0, 1))) *
        look.textSize;
    final line = fs * 1.4;
    final columns = tall && count > 4 ? (count % 3 == 0 ? 3 : 4) : count;
    final rows = (count / columns).ceil();
    // A long text pushes the row down.
    final textWidth = tall ? size.width - m * 2 : size.width * 0.36;
    final textLines = (look.text.length * fs * _letter * 1.08 / textWidth)
        .ceil();
    final top = math.max(
      size.height * (tall ? 0.4 : 0.515),
      size.height * 0.252 + line * (textLines + 4.4),
    );
    final between = line * 2.6;
    final room = size.height - m - line * 2.5 - top;
    final width = math.max(
      8.0,
      math.min(
        (size.width - m * 2) / (columns + 0.25 * (columns - 1)),
        (room - between * (rows - 1)) / rows * _small,
      ),
    );
    final share = (0.397 + (1.5 - shape) * 0.17).clamp(0.397, 0.56);
    final large =
        math.min(size.width * share, size.height * 0.785 * _large) *
        look.pictureSize;
    return _Plan._(
      size: size,
      m: m,
      fs: fs,
      line: line,
      tall: tall,
      columns: columns,
      top: top,
      between: between,
      textWidth: textWidth,
      smallWidth: width,
      largeWidth: large,
      mid: tall ? m : size.width * 0.2606,
      name: edge * 0.075 * look.nameSize,
    );
  }

  const _Plan._({
    required this.size,
    required this.m,
    required this.fs,
    required this.line,
    required this.tall,
    required this.columns,
    required this.top,
    required this.between,
    required this.textWidth,
    required this.smallWidth,
    required this.largeWidth,
    required this.mid,
    required this.name,
  });

  final Size size;
  final double m;
  final double fs;
  final double line;
  final bool tall;
  final int columns;
  final double top;
  final double between;
  final double textWidth;
  final double smallWidth;
  final double largeWidth;
  final double mid;
  final double name;

  double get largeHeight => largeWidth / _large;
  double get largeX => size.width - m - largeWidth;
  double get reach => largeHeight + m;

  /// Left and top of a picture in the row.
  (double, double) small(int i) => (
    m + i % columns * smallWidth * 1.25,
    top + i ~/ columns * (smallWidth / _small + between),
  );
}
