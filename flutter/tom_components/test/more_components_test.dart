import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:tomm/tomm.dart';

Widget host(Widget child) => MaterialApp(
  home: Scaffold(body: Center(child: child)),
);

/// A one-pixel PNG, so image widgets have something real to decode without the network.
final ImageProvider pixel = MemoryImage(
  base64Decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  ),
);

void main() {
  testWidgets('BoxRevealText and HorizontalTextScroll lay out and scroll', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(
        ListView(
          children: const [
            SizedBox(height: 500),
            BoxRevealText(
              lines: ['What I cannot create,', 'I do not understand.'],
              alignment: CrossAxisAlignment.center,
            ),
            HorizontalTextScroll(text: 'Design · Build · Ship'),
            SizedBox(height: 400),
          ],
        ),
      ),
    );
    await tester.pump();
    await tester.drag(find.byType(ListView), const Offset(0, -700));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -900));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  });

  testWidgets('TickScrollArea jumps when the ruler is tapped', (tester) async {
    await tester.pumpWidget(
      host(
        SizedBox(
          height: 400,
          width: 500,
          child: TickScrollArea(
            child: Column(
              children: [for (var i = 0; i < 60; i++) Text('Paragraph $i')],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('0%'), findsOneWidget);

    await tester.tap(find.byType(CustomPaint).last);
    await tester.pumpAndSettle();
    expect(find.text('0%'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('ScrollSpyNav moves to a tapped section', (tester) async {
    final seen = <String>[];
    await tester.pumpWidget(
      host(
        SizedBox(
          height: 420,
          width: 640,
          child: ScrollSpyNav(
            title: 'How it works',
            onChanged: seen.add,
            sections: [
              for (final id in ['index', 'line', 'rule', 'edges'])
                SpySection(
                  id: id,
                  title: 'The $id',
                  child: SizedBox(height: 300, child: Text('About the $id')),
                ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('THE EDGES').first);
    await tester.pumpAndSettle();
    expect(seen, contains('edges'));
    expect(tester.takeException(), isNull);
  });

  testWidgets('ExpandColumns and ExpandOnHover open the tapped item', (
    tester,
  ) async {
    int? column;
    int? panel;
    await tester.pumpWidget(
      host(
        Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ExpandColumns(
              height: 200,
              onChanged: (i) => column = i,
              items: [
                for (final n in ['Curie', 'Einstein', 'Bohr'])
                  ColumnItem(title: n, meta: '1921', image: pixel),
              ],
            ),
            SizedBox(
              width: 600,
              child: ExpandOnHover(
                height: 160,
                onChanged: (i) => panel = i,
                items: [
                  for (final n in ['Feynman', 'Dirac', 'Tesla'])
                    ExpandItem(title: n, subtitle: 'Physics', image: pixel),
                ],
              ),
            ),
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('BOHR'));
    await tester.pumpAndSettle();
    expect(column, 2);

    await tester.tap(find.bySemanticsLabel('Tesla'));
    await tester.pumpAndSettle();
    expect(panel, 2);
    expect(tester.takeException(), isNull);
  });

  testWidgets('HoverMembers and ProjectIndex swap their captions', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(
        Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            HoverMembers(
              title: 'Physics',
              members: [
                Member(name: 'Feynman', role: 'QED', image: pixel),
                Member(name: 'Curie', role: 'Radioactivity', image: pixel),
              ],
            ),
            ProjectIndex(
              previewWidth: 80,
              projects: [
                IndexProject(name: 'Feynman', meta: '1965', image: pixel),
                IndexProject(name: 'Curie', meta: '1903', image: pixel),
              ],
            ),
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('PHYSICS'), findsOneWidget);
    expect(find.text('2 PEOPLE'), findsOneWidget);

    await tester.tap(find.bySemanticsLabel('Curie, Radioactivity'));
    await tester.pumpAndSettle();
    expect(find.text('RADIOACTIVITY'), findsOneWidget);

    expect(find.text('1965'), findsOneWidget);
    await tester.tap(find.text('CURIE').last);
    await tester.pumpAndSettle();
    expect(find.text('1903'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('tickets and the slip render, with real QR codes', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(
        SingleChildScrollView(
          child: Column(
            children: [
              const AdmissionTicket(
                venue: 'TOM Museum\nof Small Interfaces',
                number: '000 114 351',
                date: '11-11-26',
                kind: 'General ticket',
                time: '14.00 to 16.00',
                qr: 'https://tomm.one',
                logo: Icon(Icons.pets),
              ),
              const EventTicket(
                kicker: 'TOM talks',
                title: 'The grammar of motion',
                day: '19',
                month: 'November 2026',
                number: '000 114 351',
                qr: 'https://tomm.one/components/event-ticket',
                details: [
                  TicketDetail('Day', 'Thursday'),
                  TicketDetail('Doors', '19.00'),
                  TicketDetail('Venue', 'Studio 4'),
                  TicketDetail('Seat', 'B 12'),
                ],
              ),
              ResultSlip(
                title: const ['TOM component', 'result', 'slip'],
                about: 'An open-source library of components.',
                disclaimer: 'Copy one file, change anything, ship it.',
                wordmark: 'TOM',
                figure: const Icon(Icons.pets),
                contacts: const [SlipContact('X', '@hatemrihan')],
                places: const [
                  SlipPlace('Source', ['github.com/hatemrihan/tom']),
                ],
                credit: 'Built by hand.',
                printedAt: DateTime(2026, 11, 11, 14, 5),
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pump();
    expect(find.byType(TomQr), findsNWidgets(3));
    expect(find.text('GENERAL TICKET'), findsOneWidget);
    expect(find.text('19'), findsOneWidget);
    expect(find.text('DATE  11/11/2026'), findsOneWidget);
    expect(find.text('TIME  14:05'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('ReceiptPrinter shows processing, then approves and prints', (
    tester,
  ) async {
    var approved = false;
    await tester.pumpWidget(
      host(
        SingleChildScrollView(
          child: ReceiptPrinter(onApproved: () => approved = true),
        ),
      ),
    );
    expect(find.text('PROCESSING PAYMENT'), findsOneWidget);
    expect(find.text('£14.52'), findsWidgets); // 12.10 plus 20% VAT

    await tester.pump(const Duration(milliseconds: 2300));
    await tester.pump(const Duration(milliseconds: 1900));
    expect(approved, isTrue);
    expect(find.text('APPROVED'), findsOneWidget);
    expect(find.text('2 × FLAT WHITE'), findsOneWidget);
    expect(find.text('VAT 20%'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('DrawingCursor keeps strokes and exports a PNG', (tester) async {
    Uint8List? saved;
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 400,
          height: 300,
          child: DrawingCursor(onSave: (bytes) => saved = bytes),
        ),
      ),
    );
    final state = tester.state<DrawingCursorState>(find.byType(DrawingCursor));
    expect(state.isEmpty, isTrue);

    await tester.dragFrom(
      tester.getCenter(find.byType(DrawingCursor)),
      const Offset(80, 40),
    );
    await tester.pump();
    expect(state.isEmpty, isFalse);

    final bytes = await tester.runAsync(() => state.toPng());
    expect(bytes, isNotNull);
    expect(bytes!.sublist(1, 4), utf8.encode('PNG'));

    await tester.runAsync(() async {
      await tester.tap(find.text('SAVE PNG'));
      await Future<void>.delayed(const Duration(milliseconds: 200));
    });
    expect(saved, isNotNull);

    await tester.tap(find.text('CLEAR'));
    await tester.pump();
    expect(state.isEmpty, isTrue);
  });

  testWidgets('StairsPreloader counts, lifts and reports completion', (
    tester,
  ) async {
    var done = false;
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 400,
          height: 300,
          child: StairsPreloader(
            onComplete: () => done = true,
            child: const Center(child: Text('Page')),
          ),
        ),
      ),
    );
    expect(find.text('LOADING'), findsOneWidget);
    await tester.pumpAndSettle(const Duration(milliseconds: 100));
    expect(done, isTrue);
    expect(find.text('LOADING'), findsNothing);
    expect(find.text('Page'), findsOneWidget);
  });

  testWidgets('WordsPreloader says each word, lifts and reports completion', (
    tester,
  ) async {
    var done = false;
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 400,
          height: 300,
          child: WordsPreloader(
            words: const ['Hello', 'Bonjour', 'Ciao'],
            onComplete: () => done = true,
            child: const Center(child: Text('Page')),
          ),
        ),
      ),
    );
    expect(find.text('Hello'), findsOneWidget);
    expect(find.text('LOADING'), findsOneWidget);
    // The second word arrives once the first has had its time.
    await tester.pump(const Duration(milliseconds: 1050));
    expect(find.text('Bonjour'), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 180));
    expect(find.text('Ciao'), findsOneWidget);
    await tester.pumpAndSettle(const Duration(milliseconds: 100));
    expect(done, isTrue);
    expect(find.text('LOADING'), findsNothing);
    expect(find.text('Page'), findsOneWidget);
  });

  testWidgets(
    'HatoomGallery swirls, blurs only the far cards and its button works',
    (tester) async {
      var taps = 0;
      await tester.pumpWidget(
        host(
          SizedBox(
            width: 400,
            height: 300,
            child: HatoomGallery(
              images: [pixel, pixel, pixel],
              title: 'Universe',
              subtitle: 'Article',
              button: 'Explore',
              onButtonPressed: () => taps++,
              labels: const ('Left', 'Middle', 'Year 26'),
              cards: 100,
            ),
          ),
        ),
      );
      // Asking for too many is capped.
      final cards = find.byType(ImageFiltered);
      expect(cards, findsNWidgets(24));
      final blurred = tester
          .widgetList<ImageFiltered>(cards)
          .where((c) => c.enabled)
          .length;
      expect(blurred, inInclusiveRange(1, 12));

      // The title fades in and the cards move on.
      double titleOpacity() => tester
          .widget<Opacity>(
            find
                .ancestor(
                  of: find.text('Universe'),
                  matching: find.byType(Opacity),
                )
                .first,
          )
          .opacity;
      expect(titleOpacity(), 0);
      final card = find.byKey(const ValueKey(12));
      Matrix4 at() => tester.widget<Transform>(card).transform.clone();
      final before = at();
      await tester.pump(const Duration(milliseconds: 100));
      await tester.pump(const Duration(milliseconds: 1500));
      expect(titleOpacity(), 1);
      expect(at(), isNot(before));

      expect(find.text('YEAR 26'), findsOneWidget);
      await tester.tap(find.text('Explore'));
      expect(taps, 1);
    },
  );

  testWidgets('HatoomGallery opens a tapped card, and rests while it is open', (
    tester,
  ) async {
    int? tapped;
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 600,
          height: 500,
          child: HatoomGallery(
            images: [pixel, pixel, pixel, pixel],
            title: 'Universe',
            burst: true,
            onCardTap: (i) => tapped = i,
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(seconds: 2));

    // A sharp card, out where it can be seen.
    Finder card() {
      final area = tester.getRect(find.byType(HatoomGallery)).deflate(40);
      for (final e in find.byType(GestureDetector).evaluate()) {
        final one = find.byElementPredicate((o) => o == e);
        final c = tester.getCenter(one);
        if (area.contains(c) && (c - area.center).distance > 170) return one;
      }
      throw StateError('no card in view');
    }

    await tester.tapAt(tester.getCenter(card()));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(tapped, isNotNull);
    expect(find.bySemanticsLabel('Photo ${tapped! + 1}'), findsOneWidget);

    Matrix4 at() => tester
        .widgetList<Transform>(
          find.descendant(
            of: find.byType(HatoomGallery),
            matching: find.byType(Transform),
          ),
        )
        .first
        .transform
        .clone();
    final resting = at();
    await tester.pump(const Duration(seconds: 1));
    expect(at(), resting);

    // Tapping again puts it back, and the swirl goes on from where it was.
    await tester.tapAt(const Offset(10, 10));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pump(const Duration(milliseconds: 400));
    expect(at(), isNot(resting));
  });

  testWidgets('HatoomGallery shows every way for the title to arrive', (
    tester,
  ) async {
    for (final reveal in HatoomReveal.values) {
      await tester.pumpWidget(
        host(
          SizedBox(
            width: 600,
            height: 400,
            child: HatoomGallery(
              key: ValueKey(reveal),
              images: [pixel],
              kicker: 'New',
              title: reveal == HatoomReveal.letters ? 'أهلاً بك' : 'One two',
              reveal: reveal,
              inward: true,
              clockwise: true,
              grayscale: 1,
              border: 2,
              shadow: 1,
              ratio: 0.8,
              place: Alignment.bottomCenter,
            ),
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 100));
      await tester.pump(const Duration(milliseconds: 300));
      await tester.pump(const Duration(seconds: 1));
      expect(tester.takeException(), isNull);
      expect(
        find.text(reveal == HatoomReveal.letters ? 'أهلاً بك' : 'One two'),
        findsOneWidget,
      );
    }
  });

  testWidgets('HatoomGallery stands still and sharp without animations', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: HatoomGallery(images: [pixel], title: 'Universe'),
        ),
      ),
    );
    // Nothing is left running, so this settles.
    await tester.pumpAndSettle();
    expect(find.text('Universe'), findsOneWidget);
    expect(
      tester
          .widgetList<ImageFiltered>(find.byType(ImageFiltered))
          .where((c) => c.enabled),
      isEmpty,
    );
  });

  testWidgets('HatoomGallery copes with no images', (tester) async {
    await tester.pumpWidget(
      host(
        const SizedBox(
          width: 200,
          height: 200,
          child: HatoomGallery(images: [], title: 'Universe'),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(tester.takeException(), isNull);
  });

  testWidgets('SessionComplete plays from the result to the typed stats', (
    tester,
  ) async {
    Widget poster({Widget? child}) => host(
      SizedBox(
        width: 400,
        height: 500,
        child: SessionComplete(title: 'All done.', loop: false, child: child),
      ),
    );
    await tester.pumpWidget(poster());
    await tester.pump(const Duration(milliseconds: 900));
    expect(find.text('58.42s'), findsNWidgets(84));
    await tester.pump(const Duration(milliseconds: 900));
    expect(find.text('58.42s'), findsNothing);
    expect(find.text('done.'), findsOneWidget);
    expect(tester.takeException(), isNull);
    final middle = tester.getCenter(find.text('All')).dy;
    await tester.pump(const Duration(milliseconds: 1000));
    await tester.pump(const Duration(seconds: 4));
    expect(tester.getCenter(find.text('All')).dy, lessThan(middle - 80));
    expect(find.text('HR AVG:'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(poster(child: const Text('My film')));
    expect(find.text('My film'), findsOneWidget);
  });

  testWidgets('SessionComplete is the finished poster without animations', (
    tester,
  ) async {
    await tester.pumpWidget(
      MediaQuery(
        data: const MediaQueryData(disableAnimations: true),
        child: host(
          const SizedBox(width: 600, height: 300, child: SessionComplete()),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(tester.hasRunningAnimations, isFalse);
    expect(find.text('Complete.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('CollectionTeaser opens the photo and pushes the labels apart', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 400,
          height: 500,
          child: CollectionTeaser(
            image: Image(image: pixel, fit: BoxFit.cover),
            cutout: Image(image: pixel, fit: BoxFit.cover),
            name: 'TOM',
            bottomLeft: 'Cairo',
            bottomRight: '2026',
            loop: false,
          ),
        ),
      ),
    );
    final frame = tester.getRect(find.byType(CollectionTeaser));
    double gap() =>
        tester.getRect(find.text('COLLECTION')).left -
        tester.getRect(find.text('FW26')).right;
    expect(gap(), lessThan(10));

    // The name comes up from below its edge, the first letter ahead of the last.
    await tester.pump(const Duration(milliseconds: 300));
    expect(
      tester.getRect(find.text('T')).top,
      lessThan(tester.getRect(find.text('M')).top - 1),
    );

    await tester.pump(const Duration(milliseconds: 1300));
    expect(gap(), greaterThan(250));
    await tester.pump(const Duration(seconds: 4));
    // It ends as wide as the frame, inside the margin.
    expect(tester.getRect(find.text('T')).left, closeTo(frame.left + 8, 0.5));
    expect(tester.getRect(find.text('M')).right, closeTo(frame.right - 8, 0.5));
    expect(find.text('CAIRO'), findsNWidgets(2));
    expect(tester.takeException(), isNull);
  });

  testWidgets('CollectionTeaser is the finished poster without animations', (
    tester,
  ) async {
    for (final name in ['TOM', 'هاتوم', '']) {
      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: host(
            SizedBox(
              width: 600,
              height: 300,
              child: CollectionTeaser(
                name: name,
                image: Image(image: pixel, fit: BoxFit.cover),
              ),
            ),
          ),
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect(tester.hasRunningAnimations, isFalse);
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('Lookbook opens a picture, goes on, and closes again', (
    tester,
  ) async {
    var viewed = 0;
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 760,
          height: 500,
          child: Lookbook(
            name: 'JAYASH',
            title: 'Collection / Paris',
            text: 'Made to order.',
            links: const ['Shop'],
            facts: const [('Curated by', 'Jayash')],
            footer: const ['Jayash', '2026'],
            items: [
              for (final name in ['One', 'Two', 'Three'])
                LookbookItem(
                  picture: ColoredBox(key: Key(name), color: Colors.red),
                  name: name,
                  note: 'Look',
                  onView: () => viewed++,
                ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final frame = tester.getRect(find.byType(Lookbook));
    Rect picture(String name) => tester.getRect(find.byKey(Key(name)));
    final small = picture('Two');
    expect(small.width, lessThan(frame.width / 3));
    expect(find.text('INDEX'), findsNothing);

    await tester.tap(find.byKey(const Key('Two')));
    await tester.pumpAndSettle();
    expect(picture('Two').width, greaterThan(small.width * 1.3));
    expect(picture('Two').right, closeTo(frame.right - 10.5, 1));
    expect(picture('Three').top, greaterThan(picture('Two').bottom));
    await tester.tap(find.text('VIEW ↗'));
    expect(viewed, 1);

    // The same one again goes to the next, and so does a drag.
    await tester.tap(find.byKey(const Key('Two')));
    await tester.pumpAndSettle();
    final open = picture('Three').top;
    await tester.drag(find.byKey(const Key('Three')), const Offset(0, 260));
    await tester.pumpAndSettle();
    expect(picture('Two').top, closeTo(open, 1));

    await tester.tap(find.text('INDEX'));
    await tester.pumpAndSettle();
    expect(picture('Two'), rectMoreOrLessEquals(small, epsilon: 0.5));
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Lookbook plays, fits tall frames and Arabic, and stands still', (
    tester,
  ) async {
    for (final (still, direction, size, count) in [
      (false, TextDirection.ltr, const Size(300, 500), 7),
      (false, TextDirection.rtl, const Size(500, 500), 9),
      (true, TextDirection.rtl, const Size(300, 500), 1),
      (true, TextDirection.ltr, const Size(300, 500), 0),
    ]) {
      await tester.pumpWidget(
        MediaQuery(
          key: UniqueKey(),
          data: MediaQueryData(disableAnimations: still),
          child: host(
            Directionality(
              textDirection: direction,
              child: SizedBox.fromSize(
                size: size,
                child: Lookbook(
                  play: true,
                  name: 'جياش',
                  title: 'مجموعة / باريس',
                  text: 'كل قطعة تُصنع عند الطلب ' * 6,
                  links: const ['Shop', 'Collections', 'Journal', 'About'],
                  actions: const ['Search', 'Contact', 'Bag'],
                  footer: const ['Jayash Atelier', 'Made to order', '2026'],
                  items: [
                    for (var i = 0; i < count; i++)
                      const LookbookItem(picture: SizedBox(), name: 'Coat'),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
      for (var i = 0; i < 110; i++) {
        await tester.pump(const Duration(milliseconds: 100));
        expect(tester.takeException(), isNull);
      }
      expect(tester.hasRunningAnimations, !still);
    }
  });

  testWidgets('ProjectShowcase swaps the words and shows the pictures', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 640,
          height: 480,
          child: ProjectShowcase(
            loop: false,
            tracking: 0,
            pictures: [Image(image: pixel, fit: BoxFit.cover)],
          ),
        ),
      ),
    );
    final frame = tester.getRect(find.byType(ProjectShowcase));
    Rect word(String w) => tester.getRect(find.text(w));
    double seen(int i) =>
        tester.widgetList<Opacity>(find.byType(Opacity)).elementAt(i).opacity;
    expect(word('NEW').left, closeTo(frame.left + 32, 0.5));
    expect(word('PROJECT').right, closeTo(frame.right - 32, 0.5));
    expect(word('NEW').top, lessThan(word('PROJECT').top));
    expect(seen(0), 0);

    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1005));
    // The first word stops just short of the margin.
    expect(word('NEW').right, closeTo(frame.right - 38, 4));
    expect(word('PROJECT').left, closeTo(frame.left + 32, 0.5));
    for (var i = 0; i < 8; i++) {
      expect(seen(i), 1);
    }

    // It stops on the last arrangement, back on the sides they came from, on
    // each other's lines.
    await tester.pump(const Duration(seconds: 4));
    expect(word('NEW').left, closeTo(frame.left + 32, 0.5));
    expect(word('NEW').top, greaterThan(word('PROJECT').top));
    expect(seen(0), 1);
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('ProjectShowcase fits long words, no pictures and stillness', (
    tester,
  ) async {
    for (final word in ['Internationalisation', 'مشروع', '']) {
      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: host(
            SizedBox(
              width: 300,
              height: 500,
              child: ProjectShowcase(
                second: word,
                pictures: const [],
                radius: 2,
                grayscale: 1,
              ),
            ),
          ),
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect(tester.hasRunningAnimations, isFalse);
      expect(tester.getSize(find.text(word)).width, lessThan(270.5));
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('AnimatedQuote says each word, then makes room for the name', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 400,
          height: 500,
          child: AnimatedQuote(
            quote: 'I do not\nrush into work.',
            name: 'Nikola Tesla',
            role: '1919',
            picture: Image(image: pixel, fit: BoxFit.cover),
            avatar: Image(image: pixel, fit: BoxFit.cover),
            loop: false,
          ),
        ),
      ),
    );
    final frame = tester.getRect(find.byType(AnimatedQuote));
    double seen(String text) => tester
        .widget<Opacity>(
          find.ancestor(of: find.text(text), matching: find.byType(Opacity)),
        )
        .opacity;
    Rect pane() => tester.getRect(find.byType(BackdropFilter));
    expect(find.byType(BackdropFilter), findsNothing);

    // The first word is there while the pane still rises, the last one is not.
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 800));
    expect(seen('I'), 1);
    expect(seen('work.'), 0);

    await tester.pump(const Duration(milliseconds: 550));
    expect(seen('work.'), 1);
    expect(seen('NIKOLA TESLA'), 0);
    final before = pane();
    expect(before.bottom, closeTo(frame.bottom - 21.6, 0.5));

    await tester.pump(const Duration(seconds: 6));
    expect(pane().bottom, closeTo(before.bottom, 0.5));
    expect(pane().height, greaterThan(before.height + 40));
    expect(seen('NIKOLA TESLA'), 1);
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('AnimatedQuote fits any quote and stands still', (tester) async {
    for (final quote in [
      List.filled(60, 'different').join(' '),
      'Donaudampfschifffahrtsgesellschaft',
      'طريقتي مختلفة. لا أتعجل العمل.',
      '',
    ]) {
      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: host(
            SizedBox(
              width: 600,
              height: 300,
              child: AnimatedQuote(quote: quote, name: 'Tesla'),
            ),
          ),
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect(tester.hasRunningAnimations, isFalse);
      expect(tester.getSize(find.byType(BackdropFilter)).height, lessThan(255));
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('ColorRays moves, and its last frame meets its first', (
    tester,
  ) async {
    Widget rays({bool still = false}) => MediaQuery(
      data: MediaQueryData(disableAnimations: still),
      child: host(
        const RepaintBoundary(
          child: SizedBox(
            width: 320,
            height: 180,
            child: ColorRays(
              title: 'made to\nmove',
              note: '2026',
              grainRate: 0,
            ),
          ),
        ),
      ),
    );
    Future<List<int>> shot() async {
      final box = tester.renderObject<RenderRepaintBoundary>(
        find
            .ancestor(
              of: find.byType(ColorRays),
              matching: find.byType(RepaintBoundary),
            )
            .first,
      );
      return (await tester.runAsync(() async {
        final image = await box.toImage();
        final bytes = await image.toByteData();
        image.dispose();
        return bytes!.buffer.asUint8List().toList();
      }))!;
    }

    double apart(List<int> a, List<int> b) {
      var sum = 0;
      for (var i = 0; i < a.length; i++) {
        sum += (a[i] - b[i]).abs();
      }
      return sum / a.length;
    }

    await tester.pumpWidget(rays());
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 200)),
    );
    await tester.pump();
    final first = await shot();
    await tester.pump(const Duration(seconds: 3));
    expect(apart(first, await shot()), greaterThan(10));
    await tester.pump(const Duration(seconds: 5));
    expect(apart(first, await shot()), lessThan(1));

    // Without animations it stands still.
    await tester.pumpWidget(rays(still: true));
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('ColorRays takes any words and settings', (tester) async {
    for (final words in [
      '',
      'a',
      'to',
      'extraordinarily long words that go on\nand on',
      'صنع\nليتحرك',
      '👨‍👩‍👧 ok',
      'one\n\ntwo\nthree\nfour\nfive',
    ]) {
      for (final size in [const Size(320, 180), const Size(90, 400)]) {
        await tester.pumpWidget(
          host(
            SizedBox.fromSize(
              size: size,
              child: ColorRays(title: words, note: words, flow: 2, turns: -1),
            ),
          ),
        );
        await tester.pump(const Duration(milliseconds: 700));
        expect(tester.takeException(), isNull, reason: words);
      }
    }
    await tester.pumpWidget(
      host(
        const SizedBox(
          width: 200,
          height: 200,
          child: ColorRays(
            colors: [],
            calm: 2,
            rays: 0,
            bands: 0,
            spray: 0,
            grain: 0,
            grainSize: 0,
            x: -40,
            y: 160,
            duration: Duration.zero,
            child: Text('logo'),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 100));
    expect(tester.takeException(), isNull);
    expect(find.text('logo'), findsOneWidget);
  });

  testWidgets(
    'KineticType plays through, says when, and hands over its sound',
    (tester) async {
      var starts = 0, ends = 0;
      Uint8List? wav;
      Widget film({bool loop = true, bool still = false}) => MediaQuery(
        data: MediaQueryData(disableAnimations: still),
        child: host(
          SizedBox(
            width: 640,
            height: 480,
            child: KineticType(
              assets: 'nowhere',
              photos: [pixel],
              loop: loop,
              onStart: () => starts++,
              onEnd: () => ends++,
              onSound: (bytes) => wav = bytes,
            ),
          ),
        ),
      );
      await tester.pumpWidget(film());
      await tester.runAsync(
        () => Future<void>.delayed(const Duration(milliseconds: 1500)),
      );
      await tester.pump();
      expect(starts, 1);
      expect(String.fromCharCodes(wav!.sublist(0, 4)), 'RIFF');
      // Two channels of 16 bits, 44100 times a second, as long as the film.
      final length = kineticDuration().inMicroseconds / 1e6;
      expect((wav!.length - 44) / 4 / 44100, closeTo(length, 0.001));
      for (var i = 0; i < 100; i++) {
        await tester.pump(const Duration(milliseconds: 200));
        expect(tester.takeException(), isNull);
      }
      expect((starts, ends), (2, 1));

      // Without animations the title stands still.
      await tester.pumpWidget(film(still: true));
      await tester.pump();
      expect(tester.hasRunningAnimations, isFalse);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('ProductStory plays through and hands over its sound', (
    tester,
  ) async {
    var starts = 0, ends = 0;
    Uint8List? wav;
    Widget film({bool still = false}) => MediaQuery(
      data: MediaQueryData(disableAnimations: still),
      child: host(
        SizedBox(
          width: 640,
          height: 360,
          child: ProductStory(
            logo: pixel,
            photos: [pixel],
            onStart: () => starts++,
            onEnd: () => ends++,
            onSound: (bytes) => wav = bytes,
          ),
        ),
      ),
    );
    await tester.pumpWidget(film());
    await tester.runAsync(() async {
      for (var i = 0; i < 100 && wav == null; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 100));
      }
    });
    await tester.pump();
    expect(starts, 1);
    expect(String.fromCharCodes(wav!.sublist(0, 4)), 'RIFF');
    final length = storyDuration().inMicroseconds / 1e6;
    expect((wav!.length - 44) / 4 / 44100, closeTo(length, 0.001));
    for (var i = 0; i < 180; i++) {
      await tester.pump(const Duration(milliseconds: 230));
      expect(tester.takeException(), isNull);
    }
    expect((starts, ends), (2, 1));

    // Without animations the end stands still.
    await tester.pumpWidget(film(still: true));
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('ProductStory takes any scenes', (tester) async {
    for (final words in [
      '',
      'a',
      'An extraordinarily long line that has to be made much smaller',
      'لا أحد يُنسى',
      '👨‍👩‍👧 ok',
    ]) {
      final row = StoryRow(title: words, note: words, tag: words, then: words);
      final phone = StoryScreen(
        title: words,
        menu: [words, words],
        rows: List.filled(7, row),
      );
      final window = StoryScreen.window(
        title: words,
        menu: List.filled(12, words),
        button: words,
        counts: [(words, words)],
        rows: [
          row,
          StoryRow(title: words, on: false),
        ],
      );
      final scenes = [
        const StoryScene.logo(),
        StoryScene.title(big: words, text: words, accent: words),
        StoryScene.words(text: words),
        StoryScene.wall(word: words),
        StoryScene.ask(before: words, after: words, screen: window),
        for (final gesture in StoryGesture.values)
          StoryScene.act(
            text: words,
            gesture: gesture,
            screen: gesture == StoryGesture.tap ? window : phone,
            pick: 9,
            answer: words,
            detail: words,
          ),
        StoryScene.act(
          text: words,
          screen: StoryScreen(image: pixel),
          spot: Rect.zero,
        ),
        const StoryScene.ask(before: 'x', screen: StoryScreen()),
        const StoryScene.act(text: 'x', screen: StoryScreen()),
        StoryScene.mark(text: words),
        StoryScene.remind(
          text: words,
          alerts: List.filled(6, StoryAlert(title: words, time: words)),
        ),
        const StoryScene.remind(alerts: []),
        StoryScene.end(line: words, address: words),
      ];
      final length = storyDuration(scenes: scenes, bpm: 140);
      for (var i = 0; i <= 150; i++) {
        await tester.pumpWidget(
          host(
            SizedBox(
              width: i.isEven ? 500 : 240,
              height: 300,
              child: ProductStory(
                scenes: scenes,
                bpm: 140,
                logo: null,
                name: words,
                colors: i % 3 == 0 ? const [] : const [Color(0xFF3BB79F)],
                time: length * (i / 150),
              ),
            ),
          ),
        );
        expect(tester.takeException(), isNull, reason: '"$words" at $i');
      }
      expect(storySound(scenes: scenes, bpm: 140).length, greaterThan(44));
    }
    await tester.pumpWidget(host(const ProductStory(scenes: [], logo: null)));
    expect(tester.takeException(), isNull);
  });

  testWidgets('KineticType takes any scenes', (tester) async {
    for (final words in [
      '',
      'a',
      'extraordinary',
      'كل شيء يتحرك',
      '👨‍👩‍👧 ok',
      'two words\nand lines',
    ]) {
      final scenes = [
        KineticScene.object(before: words, after: words),
        KineticScene.desktop(word: words),
        KineticScene.typing(text: words),
        KineticScene.stack(top: words, bottom: words),
        KineticScene.balls(text: words, word: words),
        KineticScene.rings(text: words, label: words),
        KineticScene.assemble(word: words, badge: words, stamp: words),
        KineticScene.build(start: words, word: words),
        KineticScene.smear(word: words, emoji: words),
        KineticScene.symbols(symbols: [words], object: KineticObject.key),
        KineticScene.script(words: [words], label: words),
        KineticScene.orbit(text: words),
        KineticScene.blocks(letters: words),
        KineticScene.keys(letters: words, word: words),
        KineticScene.huge(word: words),
        KineticScene.tags(
          before: words,
          word: words,
          tags: List.filled(12, words),
        ),
        KineticScene.title(title: words, line: words),
        KineticScene.lines(lines: [words, words]),
        KineticScene.credit(lines: [words]),
        const KineticScene.symbols(symbols: []),
        const KineticScene.credit(steps: 2),
      ];
      final length = kineticDuration(scenes: scenes, bpm: 140);
      for (var i = 0; i <= 120; i++) {
        await tester.pumpWidget(
          host(
            SizedBox(
              width: i.isEven ? 500 : 280,
              height: 400,
              child: KineticType(
                scenes: scenes,
                bpm: 140,
                assets: 'nowhere',
                time: length * (i / 120),
              ),
            ),
          ),
        );
        expect(tester.takeException(), isNull, reason: '"$words" at $i');
      }
      expect(kineticSound(scenes: scenes, bpm: 140).length, greaterThan(44));
    }
    await tester.pumpWidget(
      host(const KineticType(scenes: [], assets: 'nowhere')),
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('WordGlobe turns, and its last frame meets its first', (
    tester,
  ) async {
    final key = GlobalKey();
    Future<List<int>> look() async {
      final box =
          key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      return (await tester.runAsync(() async {
        final image = await box.toImage();
        final bytes = await image.toByteData();
        image.dispose();
        return bytes!.buffer.asUint8List().toList();
      }))!;
    }

    Widget globe({bool still = false, double from = 60}) => MaterialApp(
      home: MediaQuery(
        data: MediaQueryData(disableAnimations: still),
        child: Center(
          child: RepaintBoundary(
            key: key,
            child: SizedBox.square(
              dimension: 300,
              child: WordGlobe(
                text: 'the world\nis yours',
                from: from,
                grain: 0, // It is made after the first frame.
                turn: const Duration(seconds: 4),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.pumpWidget(globe());
    await tester.pump();
    final first = await look();
    await tester.pump(const Duration(seconds: 1));
    final later = await look();
    await tester.pump(const Duration(seconds: 3));
    expect(listEquals(later, first), isFalse);
    expect(listEquals(await look(), first), isTrue);

    // Without animations it stands still, with the words in front.
    await tester.pumpWidget(globe(still: true));
    final still = await look();
    await tester.pump(const Duration(seconds: 1));
    expect(listEquals(await look(), still), isTrue);
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('WordGlobe takes any words and settings', (tester) async {
    for (final text in [
      '',
      'العالم\nلك',
      'Donaudampfschifffahrtsgesellschaft and everybody else in town',
      'a\nb\nc\nd\ne\nf\ng',
    ]) {
      await tester.pumpWidget(
        MaterialApp(
          home: WordGlobe(
            text: text,
            lean: 90,
            tilt: -60,
            perspective: 0.8,
            spacing: 40,
            fade: 0,
            reverse: true,
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 700));
      expect(tester.takeException(), isNull);
    }
    await tester.pumpWidget(
      const MaterialApp(
        home: WordGlobe(text: 'x', turn: Duration.zero, ballSize: 0),
      ),
    );
    await tester.pump();
    expect(tester.takeException(), isNull);
  });

  testWidgets('GradientPoster comes, stays and leaves', (tester) async {
    await tester.pumpWidget(
      host(
        const SizedBox(
          width: 540,
          height: 540,
          child: GradientPoster(
            title: 'Los Angeles Weekly',
            loop: false,
            columns: [
              ['Monday', 'Tuesday'],
              ['Friday'],
            ],
          ),
        ),
      ),
    );
    final frame = tester.getRect(find.byType(GradientPoster));
    // Whether each word of the headline shows.
    List<bool> said() {
      final seen = <bool>[];
      tester
          .widget<Text>(
            find.byWidgetPredicate((w) => w is Text && w.textSpan != null),
          )
          .textSpan!
          .visitChildren((span) {
            if (span is TextSpan && span.text != null) {
              seen.add(span.style?.color?.a != 0);
            }
            return true;
          });
      return seen;
    }

    double rule(int i) => tester
        .widgetList<FractionallySizedBox>(
          find.descendant(
            of: find.byType(GradientPoster),
            matching: find.byType(FractionallySizedBox),
          ),
        )
        .elementAt(i)
        .widthFactor!;
    double seen(String text) => tester
        .widget<Opacity>(
          find.ancestor(of: find.text(text), matching: find.byType(Opacity)),
        )
        .opacity;

    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));
    expect(said(), [true, false, false]);
    expect(rule(0), 0);
    expect(seen('MONDAY'), 0);
    await tester.pump(const Duration(milliseconds: 200));
    expect(said(), [true, true, false]);
    expect(rule(0), greaterThan(rule(1)));

    // Finished: rules drawn, lines in place, nothing outside the margins.
    await tester.pump(const Duration(milliseconds: 1500));
    expect(said(), [true, true, true]);
    expect(rule(0), 1);
    expect(rule(1), 1);
    expect(seen('TUESDAY'), 1);
    expect(
      tester.getRect(find.text('MONDAY')).left,
      closeTo(frame.left + 50, 1),
    );
    expect(
      tester.getRect(find.text('TUESDAY')).bottom,
      closeTo(frame.bottom - 50, 1),
    );

    // It leaves: the first words and rule go first, then all of it.
    await tester.pump(const Duration(milliseconds: 1500));
    expect(said().first, isFalse);
    expect(rule(0), lessThan(rule(1)));
    await tester.pump(const Duration(seconds: 2));
    expect(said(), [false, false, false]);
    expect(rule(0), 0);
    expect(seen('FRIDAY'), 0);
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('GradientPoster fits any words and stands still', (tester) async {
    for (final (title, line, size) in [
      ('Donaudampfschifffahrtsgesellschaft', 'Monday', const Size(300, 300)),
      (List.filled(30, 'weekly').join(' '), 'Friday', const Size(640, 360)),
      ('Weekly', 'Wednesday the twenty-second of March', const Size(270, 480)),
      ('طقس القاهرة هذا الأسبوع', 'الاثنين', const Size(300, 375)),
      ('', '', const Size(200, 200)),
    ]) {
      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: host(
            SizedBox.fromSize(
              size: size,
              child: GradientPoster(
                title: title,
                colors: const [Color(0xFF0040FF)],
                columns: [
                  [line, line],
                  [line],
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect(tester.hasRunningAnimations, isFalse);
      expect(tester.takeException(), isNull);
      final frame = tester.getRect(find.byType(GradientPoster));
      final lines = [
        for (final e in find.text(line.toUpperCase()).evaluate())
          tester.getRect(find.byWidget(e.widget)),
      ];
      final head = tester.getRect(
        find.byWidgetPredicate((w) => w is Text && w.textSpan != null),
      );
      expect(head.right, lessThanOrEqualTo(frame.right));
      if (line.isEmpty) continue;
      // The headline ends above the columns, and no line meets the next column.
      expect(head.bottom, lessThan(lines.first.top));
      expect(lines.first.overlaps(lines.last), isFalse);
      // Arabic starts at the right.
      expect(lines.first.left > lines.last.left, title.startsWith('ط'));
    }
    await tester.pumpWidget(
      host(
        const SizedBox(
          width: 200,
          height: 200,
          child: GradientPoster(
            title: '',
            colors: [],
            leave: Duration.zero,
            paper: Color(0xFF123456),
            picture: SizedBox(key: Key('photo')),
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.byKey(const Key('photo')), findsOneWidget);
    // The background is still there, behind the photo.
    expect(
      find.byWidgetPredicate(
        (w) => w is ColoredBox && w.color == const Color(0xFF123456),
      ),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('MenuReel uncovers one screen after another', (tester) async {
    const first = Key('first'), second = Key('second');
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 400,
          height: 500,
          child: MenuReel(
            tagline: const ['Latest', 'Arrivals'],
            left: 'Giza,\nEgypt',
            loop: false,
            items: [
              MenuReelItem(
                name: 'Pink Heart',
                picture: Image(key: first, image: pixel),
              ),
              MenuReelItem(
                name: 'Sunshine',
                picture: Image(key: second, image: pixel),
              ),
            ],
          ),
        ),
      ),
    );
    final frame = tester.getRect(find.byType(MenuReel));
    double seen(String text) => tester
        .widget<Opacity>(
          find.ancestor(of: find.text(text), matching: find.byType(Opacity)),
        )
        .opacity;

    // The second line comes a moment after the first.
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    expect(seen('LATEST'), 1);
    expect(seen('ARRIVALS'), 0);
    expect(find.byKey(first), findsNothing);
    await tester.pump(const Duration(milliseconds: 400));
    expect(seen('ARRIVALS'), 1);

    // Halfway through its time the first product rests a little below the middle.
    await tester.pump(const Duration(milliseconds: 1900));
    expect(find.byKey(first), findsOneWidget);
    final rest = tester.getCenter(find.byKey(first));
    expect(rest.dx, closeTo(frame.center.dx, 1));
    expect(rest.dy, closeTo(frame.center.dy + 20, 1));
    expect(tester.getRect(find.byKey(first)).height, closeTo(276, 6));
    // Its names are cut off at the edge of its own screen.
    expect(
      find.ancestor(
        of: find.text('PINK HEART').first,
        matching: find.descendant(
          of: find.byType(MenuReel),
          matching: find.byWidgetPredicate(
            (w) => w is ClipRect && w.child is ColoredBox,
          ),
        ),
      ),
      findsNWidgets(2),
    );

    // It slides out over the top and uncovers the next, which does not move.
    await tester.pump(const Duration(milliseconds: 1300));
    expect(
      find.byKey(first).evaluate().isEmpty ||
          tester.getRect(find.byKey(first)).bottom < frame.top,
      isTrue,
    );
    expect(tester.getCenter(find.byKey(second)).dy, closeTo(rest.dy, 1));

    await tester.pump(const Duration(seconds: 5));
    expect(find.byKey(second), findsNothing);
    // A picture that goes out of sight takes one more frame to settle.
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
    expect(tester.takeException(), isNull);
  });

  testWidgets('MenuReel fits any words and stands still', (tester) async {
    for (final (name, size) in [
      ('Donaudampfschifffahrtsgesellschaft', const Size(400, 500)),
      (List.filled(30, 'bouquet').join(' '), const Size(640, 360)),
      ('قلب وردي', const Size(270, 480)),
      ('', const Size(300, 300)),
    ]) {
      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: host(
            SizedBox.fromSize(
              size: size,
              child: MenuReel(
                tagline: [name],
                left: name,
                right: name,
                items: [MenuReelItem(name: name)],
              ),
            ),
          ),
        ),
      );
      await tester.pump(const Duration(seconds: 1));
      expect(tester.hasRunningAnimations, isFalse);
      expect(tester.takeException(), isNull);
      // No name is taller than its row.
      for (final text in find.text(name.toUpperCase()).evaluate()) {
        expect(text.size!.height, lessThan(size.height * 0.95));
      }
    }
    await tester.pumpWidget(
      host(const SizedBox(width: 200, height: 200, child: MenuReel(items: []))),
    );
    await tester.pump(const Duration(milliseconds: 500));
    expect(tester.takeException(), isNull);
  });

  testWidgets('DevourInput swallows the text and submits it', (tester) async {
    String? sent;
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 500,
          child: DevourInput(onSubmit: (v) async => sent = v),
        ),
      ),
    );
    await tester.enterText(find.byType(EditableText), 'ada@studio.com');
    await tester.pump();
    await tester.tap(find.bySemanticsLabel('Submit'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1000));
    expect(sent, 'ada@studio.com');
    expect(find.text('Thank you'), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 2500));
    expect(tester.takeException(), isNull);
  });

  testWidgets('SwapConverter converts with live rates and flips', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(
        SwapConverter(
          loadRates: () async => const RatesSnapshot({
            'EUR': 1,
            'USD': 2,
            'EGP': 50,
          }, '2026-11-11'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('LIVE RATE, 2026-11-11'), findsOneWidget);
    expect(find.text('50'), findsOneWidget); // 100 USD at 2 USD per EUR
    expect(find.text('1 USD = 0.5 EUR'), findsOneWidget);

    await tester.tap(find.bySemanticsLabel('Swap currencies'));
    await tester.pumpAndSettle();
    expect(find.text('200'), findsOneWidget);
    expect(find.text('1 EUR = 2 USD'), findsOneWidget);
  });

  testWidgets('SwapConverter falls back when rates fail', (tester) async {
    await tester.pumpWidget(
      host(SwapConverter(loadRates: () async => throw Exception('offline'))),
    );
    await tester.pumpAndSettle();
    expect(find.text('OFFLINE, SHOWING SAVED RATES'), findsOneWidget);
  });

  testWidgets('InfiniteDragGrid wraps in every direction', (tester) async {
    final built = <int>{};
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 500,
          height: 400,
          child: InfiniteDragGrid(
            itemCount: 8,
            itemBuilder: (context, i) {
              built.add(i);
              return ColoredBox(color: Colors.primaries[i]);
            },
          ),
        ),
      ),
    );
    await tester.drag(find.byType(InfiniteDragGrid), const Offset(900, 700));
    await tester.pump(const Duration(milliseconds: 100));
    await tester.drag(
      find.byType(InfiniteDragGrid),
      const Offset(-2500, -1800),
    );
    await tester.pumpAndSettle();
    expect(built.every((i) => i >= 0 && i < 8), isTrue);
    expect(built.length, 8);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'LiquidGlassOrb, LiquidGlassLogo and TopographicFlow animate without error',
    (tester) async {
      var revealed = false;
      await tester.pumpWidget(
        host(
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const LiquidGlassOrb(
                state: OrbState.thinking,
                level: 0.6,
                size: 80,
              ),
              LiquidGlassLogo(
                size: 80,
                onComplete: () => revealed = true,
                child: const Icon(Icons.pets),
              ),
              const SizedBox(width: 300, height: 120, child: TopographicFlow()),
            ],
          ),
        ),
      );
      for (var i = 0; i < 8; i++) {
        await tester.pump(const Duration(milliseconds: 450));
      }
      expect(revealed, isTrue);
      expect(find.bySemanticsLabel('Assistant is thinking'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('ScrollColorList changes focus as it scrolls', (tester) async {
    final seen = <int>[];
    await tester.pumpWidget(
      host(
        SizedBox(
          width: 700,
          height: 400,
          child: ScrollColorList(
            haptics: false,
            onChanged: seen.add,
            items: [
              for (final (i, n) in [
                'Feynman',
                'Curie',
                'Einstein',
                'Bohr',
              ].indexed)
                ColorListItem(
                  title: n,
                  tag: 'Physics',
                  meta: '19${20 + i}',
                  color: Colors.primaries[i].shade100,
                  image: pixel,
                ),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -130));
    await tester.pumpAndSettle();
    expect(seen, isNotEmpty);
    expect(seen.every((i) => i >= 0 && i < 4), isTrue);
    expect(tester.takeException(), isNull);
  });
}
