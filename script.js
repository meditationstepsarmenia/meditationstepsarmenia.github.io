import { tr } from './localization.js';
import { getLang } from './js/nav.js';
import { loadEvents } from './events.js';

const currentDate = new Date();
const MAX_EVENTS_SHOWN = 6;
const EVENT_TIME_ZONE = 'Asia/Yerevan';
// Rendered event cards, kept so a language switch can re-localize them
let renderedEvents = [];
// Select DOM elements
const mainHeader = document.querySelector('.main-header');
const heroTagline = document.querySelector('.hero__tagline');
const whoWeAreHeader = document.querySelector('.who-we-are-header');
const whoWeAreDesc = document.querySelector('.who-we-are-desc');
const socialLinksHeader = document.querySelector('.social-links-header');
const videoLinksHeader = document.querySelector('.video-links-header');
const socialLinksTelegramChannel = document.querySelector('.telegram-channel .social-card__label')
    || Array.from(document.querySelector('.telegram-channel').childNodes).find(node => node.nodeType === Node.TEXT_NODE);
const socialLinksFacebook = document.querySelector('.facebook-page .social-card__label')
    || Array.from(document.querySelector('.facebook-page').childNodes).find(node => node.nodeType === Node.TEXT_NODE);
const socialLinksInstagram = document.querySelector('.instagram-page .social-card__label')
    || Array.from(document.querySelector('.instagram-page').childNodes).find(node => node.nodeType === Node.TEXT_NODE);
const socialLinksTelegrameGroup = document.querySelector('.telegram-group .social-card__label')
    || Array.from(document.querySelector('.telegram-group').childNodes).find(node => node.nodeType === Node.TEXT_NODE);
const socialLinksYoutubeArmenian = document.querySelector('.youtube-armenian .social-card__label');
const socialLinksYoutubeYogaScience = document.querySelector('.youtube-yoga-science .social-card__label');
const teachers = document.querySelector('.teachers');
const teacherDadaYukteshvara = document.querySelector('.teacher_dada_yukteshvara');
const teacherDidiAnandaSanjana = document.querySelector('.teacher_didi_ananda_sanjana');
const teacherDadaVijitatmananda = document.querySelector('.teacher_dada_vijitatmananda');
const nationalityArmenian = document.querySelectorAll('.nationality_armenian');
const instructors = document.querySelector('.instructors');
const instructorNarek = document.querySelector('.instructor_narek');
const instructorVardan = document.querySelector('.instructor_vardan');
const instructorDavit = document.querySelector('.instructor_davit');
const footerNote = document.querySelector('.footer-note') || document.querySelector('footer p');
const footerCopyright = document.querySelector('.footer-copyright');

// js/nav.js owns the language selector, the ?lang= URL parameter and the
// selected-flag state; it exposes the current language via getLang().
let currentLanguage = getLang();

const dayWord = (n, lang) => {
    if (lang === 'ru') {
        const mod10 = n % 10, mod100 = n % 100;
        if (mod10 === 1 && mod100 !== 11) return tr.event_remaining.day.ru;
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return tr.event_remaining.days_few.ru;
        return tr.event_remaining.days.ru;
    }
    return n === 1 ? tr.event_remaining.day[lang] : tr.event_remaining.days[lang];
};

// Calendar day of a moment in Yerevan, as a UTC timestamp (for day differences)
const yerevanDay = d => {
    const [y, m, day] = d.toLocaleDateString('en-CA', { timeZone: EVENT_TIME_ZONE }).split('-').map(Number);
    return Date.UTC(y, m - 1, day);
};

const formatEventDateTime = (event, lang) => {
    const daysLeft = Math.round((yerevanDay(event.start) - yerevanDay(new Date())) / 86400000);
    const remaining = daysLeft <= 0
        ? tr.event_remaining.today[lang]
        : lang === 'ru' && daysLeft === 1
            ? `${tr.event_remaining.in_prefix.ru}${tr.event_remaining.day.ru}` // "через день" — no numeral
            : `${tr.event_remaining.in_prefix[lang]}${daysLeft} ${dayWord(daysLeft, lang)}`;
    // Month and weekday written out in the site language ("Sunday, 13 December"),
    // so the date can't be misread as day/month vs month/day. Names come from
    // tr.event_date, not the browser locale (which may lack e.g. Armenian).
    // Year only when it isn't the current one. Times are 24-hour, as in Armenia.
    const day = new Date(yerevanDay(event.start));
    const names = tr.event_date;
    const pattern = day.getUTCFullYear() === new Date(yerevanDay(new Date())).getUTCFullYear()
        ? names.pattern[lang] : names.with_year[lang];
    const formattedDate = pattern
        .replace('{weekday}', names.weekdays[lang][day.getUTCDay()])
        .replace('{day}', day.getUTCDate())
        .replace('{month}', names.months[lang][day.getUTCMonth()])
        .replace('{year}', day.getUTCFullYear());
    const time = d => d.toLocaleTimeString('en-GB', { timeZone: EVENT_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const timeRange = event.end > event.start ? `${time(event.start)}–${time(event.end)}` : time(event.start);
    return `${formattedDate}, ${timeRange} (${remaining})`;
};

// Title: Russian and Armenian have their own, every other language shows English
const eventTitle = (event, lang) => event.title[lang] || event.title.en;

// Known instructors (tr.instructor_<name>) are localized, others shown as typed
const eventInstructor = (event, lang) =>
    tr[`instructor_${event.instructor.toLowerCase()}`]?.[lang] ?? event.instructor;

// Update content based on language
const updateContent = (lang) => {
    const eventsHeader = document.querySelector('.events-header');
    const resultArray = [];
    for (const { event, img, title, dateTime, instructor } of renderedEvents) {
        img.alt = eventTitle(event, lang);
        resultArray.push(
            { e: title, v: eventTitle(event, lang) },
            { e: dateTime, v: formatEventDateTime(event, lang) },
            { e: instructor, v: eventInstructor(event, lang) },
        );
    }

    let elementsAndValues = [
        ...resultArray,
        {e: mainHeader, v: tr.main_header[lang]},
        {e: heroTagline, v: tr.hero_tagline[lang]},
        {e: whoWeAreHeader, v: tr.who_we_are_header[lang]},
        {e: whoWeAreDesc, v: tr.who_we_are_desc[lang]},
        {e: socialLinksHeader, v: tr.social_links.header[lang]},
        {e: videoLinksHeader, v: tr.social_links.video_header[lang]},
        {e: socialLinksTelegramChannel, v: tr.social_links.telegram_channel[lang]},
        {e: socialLinksFacebook, v: tr.social_links.facebook[lang]},
        {e: socialLinksInstagram, v: tr.social_links.instagram[lang]},
        {e: socialLinksTelegrameGroup, v: tr.social_links.telegram_group[lang]},
        {e: socialLinksYoutubeArmenian, v: tr.social_links.youtube_armenian[lang]},
        {e: socialLinksYoutubeYogaScience, v: tr.social_links.youtube_yoga_science[lang]},
        {e: teachers, v: tr.teachers[lang]},
        {e: teacherDadaYukteshvara, v: tr.teacher_dada_yukteshvara[lang]},
        {e: teacherDidiAnandaSanjana, v: tr.teacher_didi_ananda_sanjana[lang]},
        {e: teacherDadaVijitatmananda, v: tr.teacher_dada_vijitatmananda[lang]},
        ...Array.from(nationalityArmenian, e => ({e, v: tr.nationality_armenian[lang]})),
        {e: instructors, v: tr.instructors[lang]},
        {e: instructorNarek, v: tr.instructor_narek[lang]},
        {e: instructorVardan, v: tr.instructor_vardan[lang]},
        {e: instructorDavit, v: tr.instructor_davit[lang]},
        {e: footerNote, v: tr.footer[lang]},
        {e: footerCopyright, v: `${tr.footer_copyright[lang]} © ${currentDate.getFullYear()}`},
    ]
    if (eventsHeader)
        elementsAndValues.push({e: eventsHeader, v: tr.events_header[lang]})

    for (const elementAndValue of elementsAndValues) {
        const value = elementAndValue.v
        if (value)
            try {
                elementAndValue.e.textContent = value
            } catch {
                if (elementAndValue.logsOff !== true)
                    console.log(`failed to update text value ${elementAndValue.v}`)
            }
    }
};

updateContent(currentLanguage);

// Re-render this page's content whenever js/nav.js switches the language
document.addEventListener('ms:languagechange', (e) => {
    currentLanguage = e.detail.lang;
    updateContent(currentLanguage);
});

const makeEl = (tag, className, text = '') => {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    return el;
};

// Returns el wrapped in a new-tab link, or el itself when there is no href
const withLink = (el, href) => {
    if (!href) return el;
    const a = document.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.appendChild(el);
    return a;
};

const renderEvents = (upcomingEvents) => {
    const eventsContainer = document.getElementById('events-container');
    if (!eventsContainer || upcomingEvents.length === 0) return;

    const eventsHeader = makeEl('h2', 'events-header', tr.events_header[currentLanguage]);
    eventsContainer.appendChild(eventsHeader);
    makeHeadingLink(eventsHeader);
    const wrapper = makeEl('div', 'events-wrapper');

    renderedEvents = upcomingEvents.slice(0, MAX_EVENTS_SHOWN).map(event => {
        const eventDiv = makeEl('div', 'event-item');

        const img = document.createElement('img');
        img.src = event.image;
        img.alt = eventTitle(event, currentLanguage);
        if (event.image) eventDiv.appendChild(withLink(img, event.link));

        const title = makeEl('p', 'event-description', eventTitle(event, currentLanguage));
        eventDiv.appendChild(withLink(title, event.link));

        const dateTime = makeEl('p', 'event-datetime', formatEventDateTime(event, currentLanguage));
        const instructor = makeEl('p', 'event-meta event-instructor', eventInstructor(event, currentLanguage));
        eventDiv.append(dateTime, instructor);

        if (event.price)
            eventDiv.appendChild(makeEl('p', 'event-meta event-price', event.price));

        if (event.location) {
            const location = withLink(makeEl('span', '', event.location), event.locationLink);
            location.classList.add('event-location');
            eventDiv.appendChild(location);
        }

        wrapper.appendChild(eventDiv);
        return { event, img, title, dateTime, instructor };
    });
    eventsContainer.appendChild(wrapper);
};

/* ============ Section links (index.html#events, #contact, #about, ...) ============ */

// Keep linked sections clear of the fixed site header, whatever its height
const siteHeader = document.querySelector('.site-header');
if (siteHeader)
    new ResizeObserver(() => document.documentElement.style
        .setProperty('--header-h', `${siteHeader.offsetHeight}px`)).observe(siteHeader);

// A section heading becomes a link to its section: clicking it scrolls there,
// puts #id in the address bar (keeping ?lang=) and copies that link to share.
// Text stays a plain text node, since language switches replace textContent.
function makeHeadingLink(heading) {
    const section = heading.closest('section[id]');
    if (!section || heading.classList.contains('section-anchor')) return;
    heading.classList.add('section-anchor');
    heading.tabIndex = 0;
    heading.setAttribute('role', 'link');
    const follow = () => {
        const url = new URL(window.location);
        url.hash = section.id;
        history.replaceState(null, '', url);
        section.scrollIntoView({ behavior: 'smooth' });
        navigator.clipboard?.writeText(url.href).then(() => {
            heading.classList.add('is-copied');
            setTimeout(() => heading.classList.remove('is-copied'), 1500);
        }, () => {});
    };
    heading.addEventListener('click', follow);
    heading.addEventListener('keydown', e => { if (e.key === 'Enter') follow(); });
}
document.querySelectorAll('section[id] > h1, section[id] > h2').forEach(makeHeadingLink);

// Opening a #section link: the events load later and push the sections below
// them down, so scroll to the target again once they're in place.
const scrollToHashTarget = () => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
};

// Events come live from the Google Sheet (see events.js) on every page load
loadEvents().then(renderEvents).then(scrollToHashTarget);
