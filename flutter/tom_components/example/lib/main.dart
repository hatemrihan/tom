import 'package:flutter/material.dart';
import 'package:tomm/tomm.dart';

void main() => runApp(const GalleryApp());

const _photos = [
  'people/einstein.jpg',
  'people/curie.jpg',
  'people/feynman.jpg',
  'people/bohr.jpg',
  'art/hatoom/hatem.webp',
  'people/dirac.jpg',
  'people/schrodinger.jpg',
  'people/oppenheimer.jpg',
  'people/tesla.jpg',
];

/// A small gallery: one screen, a handful of the widgets, nothing to set up.
class GalleryApp extends StatelessWidget {
  const GalleryApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'tomm',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        scaffoldBackgroundColor: const Color(0xFFFAFAF9),
        colorScheme: ColorScheme.fromSeed(seedColor: Tom.blue),
      ),
      home: const Gallery(),
    );
  }
}

class Gallery extends StatefulWidget {
  const Gallery({super.key});

  @override
  State<Gallery> createState() => _GalleryState();
}

class _GalleryState extends State<Gallery> {
  num _total = 1250;
  String _status = 'Nothing deleted yet';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
          children: [
            // Press and hold. Letting go early drains it back.
            Section(
              'Hold to confirm',
              note: _status,
              child: HoldToConfirm(
                label: 'Hold to delete',
                resetAfter: const Duration(seconds: 2),
                onConfirm: () => setState(() => _status = 'Deleted'),
              ),
            ),

            // Pictures spiral out from the centre, blurred until they come close. Tap one.
            Section(
              'Hatoom gallery',
              child: SizedBox(
                height: 420,
                child: HatoomGallery(
                  title: 'A whole new universe',
                  labels: const ('Hatoom gallery', '', '2026'),
                  images: [
                    for (final path in _photos)
                      NetworkImage('https://tomm.one/$path'),
                  ],
                ),
              ),
            ),

            // Words around a ball that never stops turning.
            const Section(
              'Word globe',
              child: AspectRatio(
                aspectRatio: 1,
                child: WordGlobe(text: 'the world\nis yours'),
              ),
            ),

            // Rays of colour behind a title. The loop has no seam.
            const Section(
              'Color rays',
              child: AspectRatio(
                aspectRatio: 16 / 9,
                child: ColorRays(title: 'made to\nmove', note: '2026'),
              ),
            ),

            // An 18 second type film. onSound hands over its sound as a WAV file.
            const Section(
              'Kinetic type',
              child: AspectRatio(
                aspectRatio: 4 / 3,
                child: KineticType(
                  photos: [
                    NetworkImage('https://tomm.one/art/hatoom/hatem.webp'),
                  ],
                  focus: (0.49, 0.17, 2.4),
                ),
              ),
            ),

            // A product film: your screens, circled and answering, and reminders.
            const Section(
              'Product story',
              child: AspectRatio(aspectRatio: 16 / 9, child: ProductStory()),
            ),

            // A headline word by word over a grainy gradient, then dates under rules.
            const Section(
              'Gradient poster',
              child: AspectRatio(
                aspectRatio: 1,
                child: GradientPoster(
                  title: 'Los Angeles (USA*) Weekly',
                  columns: [
                    ['Monday – 33°', 'Tuesday – 37°', 'Wednesday – 35°'],
                    [
                      'Thursday – 36°',
                      'Friday – 36°',
                      'Saturday – 31°',
                      'Sunday – 29°',
                    ],
                    ['16.03 – 22.03', '34°N / 118°W'],
                  ],
                ),
              ),
            ),

            // A tagline, then one product after another, each uncovering the next.
            const Section(
              'Menu reel',
              child: AspectRatio(
                aspectRatio: 4 / 5,
                child: MenuReel(
                  tagline: ['Latest', 'Arrivals', 'From', 'Warda'],
                  left: 'Giza,\nEgypt',
                  right: 'Order at\nshopwarda.com',
                  items: [
                    MenuReelItem(
                      name: 'Pink Heart',
                      picture: Image(
                        image: NetworkImage(
                          'https://tomm.one/art/menu/pink-heart.webp',
                        ),
                        fit: BoxFit.contain,
                      ),
                    ),
                    MenuReelItem(
                      name: 'Sunshine',
                      picture: Image(
                        image: NetworkImage(
                          'https://tomm.one/art/menu/sunshine.webp',
                        ),
                        fit: BoxFit.contain,
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Frosted glass rises over a person and their words drop in.
            const Section(
              'Animated quote',
              child: AspectRatio(
                aspectRatio: 4 / 5,
                child: AnimatedQuote(
                  quote: '" My method\nis different. I do\nnot rush into\nactual work. "',
                  name: 'Nikola Tesla,',
                  role: 'My Inventions, 1919.',
                  pictureSize: 68,
                  pictureY: -5,
                  stepBack: true,
                  light: 0.8,
                  picture: Image(
                    image: NetworkImage(
                      'https://tomm.one/art/teaser/tesla-cutout.webp',
                    ),
                    fit: BoxFit.cover,
                    alignment: Alignment.topCenter,
                  ),
                  avatar: Image(
                    image: NetworkImage(
                      'https://tomm.one/art/quote/tesla-face.webp',
                    ),
                    fit: BoxFit.cover,
                  ),
                ),
              ),
            ),

            // A row of pictures; the one you tap grows into a column.
            Section(
              'Lookbook',
              child: AspectRatio(
                aspectRatio: 3 / 5,
                child: Lookbook(
                  play: true,
                  name: 'JAYASH',
                  title: 'Collection ( Fashion ) / W26 Paris',
                  text:
                      'Jayash makes each piece to order, in limited, '
                      'numbered editions.',
                  links: const ['Shop', 'Collections', 'Journal'],
                  actions: const ['Bag 0'],
                  facts: const [('Curated by', 'Jayash Atelier')],
                  footer: const ['Jayash Atelier', 'Made to order', '2026'],
                  items: [
                    for (final (file, name, note) in const [
                      ('pleats', 'Pleats and boots', 'Lookbook'),
                      ('white-hood', 'White hood', 'Campaign'),
                      ('two-looks', 'Two looks', 'Collection'),
                      ('on-stone', 'On stone', 'Campaign'),
                      ('black-hood', 'Black hood', 'Lookbook'),
                      ('cairo-coat', 'Cairo coat', 'Ready to wear'),
                      ('rue-de-saintonge', 'Rue de Saintonge', 'Campaign'),
                    ])
                      LookbookItem(
                        picture: Image.network(
                          'https://tomm.one/art/lookbook/$file.webp',
                          fit: BoxFit.cover,
                        ),
                        name: name,
                        note: note,
                      ),
                  ],
                ),
              ),
            ),

            // Two words change places while pictures trade places around them.
            Section(
              'Project showcase',
              child: AspectRatio(
                aspectRatio: 4 / 3,
                child: ProjectShowcase(
                  pictures: [
                    for (final name in const [
                      'warda',
                      'nader',
                      'jayash',
                      'ocasoo',
                      'target',
                      'deya',
                      'warda-footer',
                      'jayash-collection',
                    ])
                      Image.network(
                        'https://tomm.one/art/showcase/$name.webp',
                        fit: BoxFit.cover,
                      ),
                  ],
                ),
              ),
            ),

            // A name rises, a photo opens behind it, and the person steps in front.
            const Section(
              'Collection teaser',
              child: AspectRatio(
                aspectRatio: 4 / 5,
                child: CollectionTeaser(
                  image: Image(
                    image: NetworkImage(
                      'https://tomm.one/art/teaser/tesla.webp',
                    ),
                    fit: BoxFit.cover,
                  ),
                  cutout: Image(
                    image: NetworkImage(
                      'https://tomm.one/art/teaser/tesla-cutout.webp',
                    ),
                    fit: BoxFit.cover,
                  ),
                  name: 'TESLA',
                  left: '1890',
                  right: 'Portrait',
                  bottomLeft: 'Smiljan | New York',
                  bottomRight: 'Born 1856',
                ),
              ),
            ),

            // A sound switch with bars that move while it is on.
            Section(
              'Music toggle',
              child: MusicToggle(
                onChanged: (on) => debugPrint(on ? 'play' : 'pause'),
              ),
            ),

            // Digits roll to the new value whenever it changes.
            Section(
              'Number flow',
              note: 'Tap the number',
              child: GestureDetector(
                onTap: () => setState(() => _total += 349),
                child: NumberFlow(
                  value: _total,
                  prefix: r'$',
                  style: const TextStyle(
                    fontSize: 44,
                    fontWeight: FontWeight.w600,
                    color: Tom.ink,
                  ),
                ),
              ),
            ),

            // Live exchange rates, with saved ones when offline.
            const Section(
              'Swap converter',
              child: SwapConverter(from: 'USD', to: 'EUR'),
            ),

            // Tickets paint a real QR code you can scan.
            const Section(
              'Admission ticket',
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: AdmissionTicket(
                  venue: 'Museum\nof Small Interfaces',
                  number: '000 114 351',
                  date: '11-11-26',
                  kind: 'General ticket',
                  time: '14.00 to 16.00',
                  qr: 'https://tomm.one',
                  logo: Icon(Icons.pets),
                ),
              ),
            ),
            const Section(
              'Event ticket',
              child: EventTicket(
                kicker: 'Evening talks',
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
            ),

            // A tournament tree. Winners are worked out from the scores.
            const Section(
              'Knockout bracket',
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: KnockoutBracket(
                  rounds: [
                    BracketRound('Semi-finals', [
                      BracketMatch(
                        BracketTeam('Croatia', score: 0),
                        BracketTeam('Argentina', score: 3),
                        note: '13 Dec',
                      ),
                      BracketMatch(
                        BracketTeam('Morocco', score: 0),
                        BracketTeam('France', score: 2),
                        note: '14 Dec',
                      ),
                    ]),
                    BracketRound('Final', [
                      BracketMatch(
                        BracketTeam('Argentina', score: 3, pens: 4),
                        BracketTeam('France', score: 3, pens: 2),
                      ),
                    ]),
                  ],
                ),
              ),
            ),

            // Words light up as the paragraph scrolls through the screen.
            const Section(
              'Text reveal on scroll',
              child: TextRevealScroll(
                text:
                    'Simple and direct. Every widget here was taken from a '
                    'real product, then cleaned up until nothing was left to remove.',
              ),
            ),
            const SizedBox(height: 320),
          ],
        ),
      ),
    );
  }
}

/// A labelled block of the gallery.
class Section extends StatelessWidget {
  const Section(this.title, {super.key, required this.child, this.note});

  final String title;
  final String? note;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 56),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(Tom.caps(title), style: Tom.label()),
              const Spacer(),
              if (note != null)
                Text(Tom.caps(note!), style: Tom.label(color: Tom.faint)),
            ],
          ),
          const SizedBox(height: 8),
          const Divider(height: 1, color: Tom.rule),
          const SizedBox(height: 24),
          Center(child: child),
        ],
      ),
    );
  }
}
