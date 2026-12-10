import type {
    Chapter,
    House,
    QuizQuestion,
    Spell,
    ThemeId,
    ThemeMeta,
    Wand,
    WandId,
} from "./types";
import { makeWandCursor } from "./data";

/* -------------------------------------------------------------------------- */
/*                                  Houses                                    */
/* -------------------------------------------------------------------------- */

export const HOUSES_EN: House[] = [
    {
        id: "gryffindor",
        name: "Gryffindor",
        nameEn: "Gryffindor",
        animal: "Lion",
        element: "Fire",
        founder: "Godric Gryffindor",
        ghost: "Nearly Headless Nick",
        motto: "Courage decides everything",
        trait: "Bravery and nobility",
        description:
            "Here they value those who step forward even when their knees shake. Gryffindors are the first into battle and the last to leave the field.",
        colors: ["#7f0909", "#e6b654"],
        defaultWand: "holly",
    },
    {
        id: "slytherin",
        name: "Slytherin",
        nameEn: "Slytherin",
        animal: "Serpent",
        element: "Water",
        founder: "Salazar Slytherin",
        ghost: "The Bloody Baron",
        motto: "The end justifies the means",
        trait: "Ambition and cunning",
        description:
            "Slytherins know how to wait, calculate and get their way. Beneath the green banners the boldest plans and the most dangerous secrets are born.",
        colors: ["#1a472a", "#c0d0c8"],
        defaultWand: "yew",
    },
    {
        id: "ravenclaw",
        name: "Ravenclaw",
        nameEn: "Ravenclaw",
        animal: "Eagle",
        element: "Air",
        founder: "Rowena Ravenclaw",
        ghost: "The Grey Lady",
        motto: "Wit beyond measure",
        trait: "Intelligence and curiosity",
        description:
            "Ravenclaws ask questions that have no answers yet. Their tower is full of books, star charts and ideas ahead of their time.",
        colors: ["#0e1a40", "#c9a66b"],
        defaultWand: "willow",
    },
    {
        id: "hufflepuff",
        name: "Hufflepuff",
        nameEn: "Hufflepuff",
        animal: "Badger",
        element: "Earth",
        founder: "Helga Hufflepuff",
        ghost: "The Fat Friar",
        motto: "Hard work and loyalty",
        trait: "Diligence and kindness",
        description:
            "Hufflepuffs are as reliable as the ground underfoot. They do not seek glory, but they are what Hogwarts rests on when everything goes off plan.",
        colors: ["#d4a017", "#fff3cf"],
        defaultWand: "oak",
    },
];

export const HOUSE_THEME_EN: Record<ThemeId, ThemeMeta> = {
    hogwarts: {
        name: "Hogwarts",
        colors: ["#8a6a2f", "#e8cf94"],
        icon: "sparkles",
    },
    gryffindor: {
        name: "Gryffindor",
        colors: ["#7f0909", "#e6b654"],
        icon: "flame",
    },
    slytherin: {
        name: "Slytherin",
        colors: ["#1a472a", "#c0d0c8"],
        icon: "waves",
    },
    ravenclaw: {
        name: "Ravenclaw",
        colors: ["#0e1a40", "#c9a66b"],
        icon: "wind",
    },
    hufflepuff: {
        name: "Hufflepuff",
        colors: ["#d4a017", "#fff3cf"],
        icon: "sprout",
    },
};

/* -------------------------------------------------------------------------- */
/*                                   Wands                                    */
/* -------------------------------------------------------------------------- */

export const WANDS_EN: Wand[] = [
    {
        id: "holly",
        name: "Holly and phoenix feather",
        wood: "Holly",
        core: "Phoenix feather",
        owner: "Harry Potter",
        color: "#ff6b4a",
        cursor: makeWandCursor("#6b3f22", "#ffd27a", "#ff5a3c"),
    },
    {
        id: "elder",
        name: "Elder and thestral hair",
        wood: "Elder",
        core: "Thestral hair",
        owner: "Albus Dumbledore",
        color: "#a78bfa",
        cursor: makeWandCursor("#3a2a44", "#d8c2ff", "#8b5cf6"),
    },
    {
        id: "yew",
        name: "Yew and phoenix feather",
        wood: "Yew",
        core: "Phoenix feather",
        owner: "The Dark Lord",
        color: "#34d399",
        cursor: makeWandCursor("#2b2018", "#8effc1", "#22c55e"),
    },
    {
        id: "hawthorn",
        name: "Hawthorn and unicorn hair",
        wood: "Hawthorn",
        core: "Unicorn hair",
        owner: "Draco Malfoy",
        color: "#93c5fd",
        cursor: makeWandCursor("#8a5a33", "#dbeafe", "#93c5fd"),
    },
    {
        id: "willow",
        name: "Willow and unicorn hair",
        wood: "Willow",
        core: "Unicorn hair",
        owner: "Ron Weasley",
        color: "#5eead4",
        cursor: makeWandCursor("#7a5a34", "#c7fff2", "#2dd4bf"),
    },
    {
        id: "vine",
        name: "Vine and dragon heartstring",
        wood: "Vine",
        core: "Dragon heartstring",
        owner: "Hermione Granger",
        color: "#fbbf24",
        cursor: makeWandCursor("#5b3a1e", "#ffe6a3", "#f59e0b"),
    },
    {
        id: "oak",
        name: "Oak and unicorn hair",
        wood: "Oak",
        core: "Unicorn hair",
        owner: "Rubeus Hagrid",
        color: "#f59e0b",
        cursor: makeWandCursor("#8b5a2b", "#ffe08a", "#d97706"),
    },
];

export const WANDS_BY_ID_EN: Record<WandId, Wand> = WANDS_EN.reduce(
    (acc, wand) => ({ ...acc, [wand.id]: wand }),
    {} as Record<WandId, Wand>
);

/* -------------------------------------------------------------------------- */
/*                                  Spells                                    */
/* -------------------------------------------------------------------------- */

export const SPELLS_EN: Spell[] = [
    {
        id: "lumos",
        name: "Lumos",
        latin: "Lumos",
        kind: "Charm",
        color: "#ffd76a",
        description: "Lights the tip of your wand. Every first-year's first spell.",
    },
    {
        id: "nox",
        name: "Nox",
        latin: "Nox",
        kind: "Charm",
        color: "#8b8bff",
        description: "Puts out the light of Lumos and brings the dark back. Perfect for night walks.",
    },
    {
        id: "expelliarmus",
        name: "Expelliarmus",
        latin: "Expelliarmus",
        kind: "Combat",
        color: "#ff5a5a",
        description: "Disarms your opponent and sends their wand flying.",
    },
    {
        id: "wingardium",
        name: "Wingardium Leviosa",
        latin: "Wingardium Leviosa",
        kind: "Charm",
        color: "#7dd3fc",
        description: "Lifts an object into the air. Just remember where the stress goes.",
    },
    {
        id: "patronum",
        name: "Expecto Patronum",
        latin: "Expecto Patronum",
        kind: "Defence",
        color: "#c4b5fd",
        description: "Summons a silver guardian from your happiest memory.",
    },
    {
        id: "accio",
        name: "Accio",
        latin: "Accio",
        kind: "Charm",
        color: "#fbbf24",
        description: "Calls an object straight into your hand. Works even on a broom.",
    },
    {
        id: "incendio",
        name: "Incendio",
        latin: "Incendio",
        kind: "Combat",
        color: "#fb7185",
        description: "Conjures flame. Use it only where there are no forbidden books.",
    },
    {
        id: "alohomora",
        name: "Alohomora",
        latin: "Alohomora",
        kind: "Charm",
        color: "#34d399",
        description: "Opens locks. It will not open what stronger magic protects.",
    },
    {
        id: "petrificus",
        name: "Petrificus Totalus",
        latin: "Petrificus Totalus",
        kind: "Curse",
        color: "#a3a3a3",
        description: "Locks every muscle. Your opponent drops like a wooden doll.",
    },
    {
        id: "riddikulus",
        name: "Riddikulus",
        latin: "Riddikulus",
        kind: "Defence",
        color: "#f472b6",
        description: "Turns a boggart into something funny. Laughter is the best weapon against fear.",
    },
    {
        id: "aguamenti",
        name: "Aguamenti",
        latin: "Aguamenti",
        kind: "Charm",
        color: "#38bdf8",
        description: "Creates clean water. Useful for putting out fires and for tea.",
    },
    {
        id: "stupefy",
        name: "Stupefy",
        latin: "Stupefy",
        kind: "Combat",
        color: "#f87171",
        description: "Stuns your opponent. One of the most reliable moves in a duel.",
    },
];

/* -------------------------------------------------------------------------- */
/*                              Sorting hat quiz                              */
/* -------------------------------------------------------------------------- */

export const QUIZ_EN: QuizQuestion[] = [
    {
        id: "dragon",
        question: "You meet a dragon in the Forbidden Forest. What do you do?",
        options: [
            { text: "Move closer: they definitely won't show this in class", house: "gryffindor" },
            { text: "Read the situation and find a path where the dragon won't get in my way", house: "slytherin" },
            { text: "First recall everything I've read about dragons", house: "ravenclaw" },
            { text: "Check whether it is hurt and needs help", house: "hufflepuff" },
        ],
    },
    {
        id: "subject",
        question: "Which lesson would you attend even without a timetable?",
        options: [
            { text: "Charms and duelling", house: "gryffindor" },
            { text: "Potions and the art of intrigue", house: "slytherin" },
            { text: "Astronomy and ancient runes", house: "ravenclaw" },
            { text: "Herbology and care of magical creatures", house: "hufflepuff" },
        ],
    },
    {
        id: "friend",
        question: "Your friend is in trouble. Your first thought?",
        options: [
            { text: "I run to help without waiting for a plan", house: "gryffindor" },
            { text: "I find out who is to blame and what leverage I have on them", house: "slytherin" },
            { text: "I gather the facts and devise a clever plan", house: "ravenclaw" },
            { text: "I stay beside them and make sure they are not alone", house: "hufflepuff" },
        ],
    },
    {
        id: "reward",
        question: "What matters most to you?",
        options: [
            { text: "Recognition and glory", house: "gryffindor" },
            { text: "Power and influence", house: "slytherin" },
            { text: "Knowledge and discovery", house: "ravenclaw" },
            { text: "True friends and a cosy home", house: "hufflepuff" },
        ],
    },
    {
        id: "library",
        question: "You slip into the Restricted Section. Where do you start?",
        options: [
            { text: "I take the most dangerous book: if it's forbidden, it must be interesting", house: "gryffindor" },
            { text: "I look for whatever will give me an edge over the others", house: "slytherin" },
            { text: "I study the catalogue and the protection system", house: "ravenclaw" },
            { text: "I call a friend: together it is less frightening", house: "hufflepuff" },
        ],
    },
    {
        id: "rules",
        question: "How do you feel about rules?",
        options: [
            { text: "Rules exist to be broken", house: "gryffindor" },
            { text: "Rules are a tool. What matters is who writes them", house: "slytherin" },
            { text: "First I work out why they are needed", house: "ravenclaw" },
            { text: "I try not to break them so I never let anyone down", house: "hufflepuff" },
        ],
    },
];

/* -------------------------------------------------------------------------- */
/*                                  Chapters                                  */
/* -------------------------------------------------------------------------- */

export const CHAPTERS_EN: Chapter[] = [
    {
        id: "letter",
        kicker: "Chapter I",
        title: "A Letter from Nowhere",
        quote: "An owl does not ask permission.",
        icon: "mail",
        paragraphs: [
            "The house on Privet Drive looked as if it had been built out of boredom: the same windows, the same curtains, the same \u201ckeep your head down\u201d. You had lived there as long as you could remember, and you had long stopped waiting for miracles.",
            "On the night before your birthday something tapped on the glass. An owl sat on the sill, unflappable as a tax inspector, holding an envelope of thick paper. There was no stamp. Only your name, written in green ink.",
            "A faint smell of dust, wax and freshly cut grass trailed from the envelope. Inside was a note: \u201cYou are expected. Platform 9\u00be. Do not be late.\u201d",
        ],
        choice: {
            prompt: "The owl watches you expectantly. What will you do?",
            options: [
                {
                    label: "Break the seal right now",
                    result: "You break the seal. The ink flashes gold, and a warm wind passes through the room.",
                    points: 10,
                },
                {
                    label: "Hide the letter until morning",
                    result: "You tuck the envelope under your pillow. The owl huffs, but stays on the sill until dawn.",
                    points: 5,
                },
            ],
        },
    },
    {
        id: "platform",
        kicker: "Chapter II",
        title: "Platform 9\u00be",
        quote: "Sometimes a wall is just a door.",
        icon: "train",
        paragraphs: [
            "The station smelled of steam and wet stone. Between platforms 9 and 10 stood a brick wall, perfectly ordinary except for a sign: \u201c9\u00be\u201d.",
            "You looked around. People hurried past with suitcases; no one looked at you. Then a trolley loaded with trunks rolled by and vanished straight into the wall.",
            "Somewhere behind the bricks a whistle sounded. It was so sure of itself, as if it knew you would step through anyway.",
        ],
        choice: {
            prompt: "How will you reach the platform?",
            options: [
                {
                    label: "Run at the wall and pass through",
                    result: "You close your eyes and take a step. The wall is warm as a palm, and it lets you through.",
                    points: 10,
                },
                {
                    label: "Find a porter and ask for help",
                    result: "A moustached porter winks and nods at the wall: \u201cFirst time? Just don't stop.\u201d",
                    points: 5,
                },
            ],
        },
    },
    {
        id: "hat",
        kicker: "Chapter III",
        title: "The Sorting Hat",
        quote: "The hat sees more than you are ready to show.",
        icon: "hat",
        paragraphs: [
            "The Great Hall greeted you with a thousand candles floating under the ceiling. The ceiling was strewn with stars, though outside the castle it was still day.",
            "On a stool lay an old patched hat. It looked so battered that it seemed kind. Then it spoke \u2014 right inside your head.",
            "\u201cAnother seeker of adventure,\u201d the hat drawled. \u201cLet us see where you are pulled strongest: to battle, to mystery, to books, or to people.\u201d",
        ],
        choice: {
            prompt: "The hat waits for your answer.",
            options: [
                {
                    label: "\u201cDecide for yourself. I trust you.\u201d",
                    result: "The hat sighs with satisfaction. \u201cA bold choice. Then I will say what I see.\u201d",
                    points: 10,
                },
                {
                    label: "\u201cMay I choose for myself?\u201d",
                    result: "The hat laughs loud enough for the whole hall. \u201cYou may. But don't complain later that I didn't warn you.\u201d",
                    points: 5,
                },
            ],
        },
    },
    {
        id: "charms",
        kicker: "Chapter IV",
        title: "The First Charms Lesson",
        quote: "Not \u201cLeviosa\u201d. Wingardium Leviosa.",
        icon: "feather",
        paragraphs: [
            "The professor set a white feather on the desk and looked at the class as if she already knew who would drop it.",
            "\u201cA swish and a flick,\u201d she said. \u201cDon't poke. Don't wave. Magic loves precision.\u201d",
            "The feather trembled. First at your neighbour's desk, then at yours. It rose a palm's width above the table and hung there, as if deciding whether to obey further.",
        ],
        choice: {
            prompt: "The feather hangs in the air. Your next move?",
            options: [
                {
                    label: "Keep practising on your own",
                    result: "You repeat the movement dozens of times. By evening the feather obeys you without a single word.",
                    points: 10,
                },
                {
                    label: "Help the neighbour who can't manage it",
                    result: "You break the movement down together. By the end of the lesson two feathers are rising.",
                    points: 5,
                },
            ],
        },
    },
    {
        id: "library",
        kicker: "Chapter V",
        title: "The Secret of the Restricted Section",
        quote: "Some books read you faster than you read them.",
        icon: "book",
        paragraphs: [
            "The library smelled of wax and old spells. Behind the rope that fenced off the Restricted Section stood a book with no title. It pulsed faintly, like a sleeping heart.",
            "You stepped closer. The pages rustled by themselves, though the windows were shut. A line surfaced on one of them: \u201cThe one who seeks the answer has already asked the question.\u201d",
            "Behind you a door creaked. The librarian had not entered yet, but she already knew someone was there.",
        ],
        choice: {
            prompt: "The book lies open. What will you do?",
            options: [
                {
                    label: "Read at least one page",
                    result: "You manage three lines. They stay in your memory as sharply as if they had been burned there.",
                    points: 10,
                },
                {
                    label: "Close the book and call the librarian",
                    result: "The librarian thanks you with a nod. \u201cSome doors are better left unopened by oneself,\u201d she says.",
                    points: 5,
                },
            ],
        },
    },
    {
        id: "patronus",
        kicker: "Chapter VI",
        title: "Expecto Patronum",
        quote: "The strongest charms are born from simple memories.",
        icon: "sparkles",
        paragraphs: [
            "Fog spread over the lake. The air turned to ice, and something ancient and hungry breathed out of the dark.",
            "\u201cA happy memory,\u201d said a voice beside you. \u201cNot the loudest one. The warmest.\u201d",
            "You raised your wand. Faces, voices, someone's laughter in a kitchen flashed through your mind. Silver light gathered at the wand's tip and surged forward.",
        ],
        choice: {
            prompt: "Which memory did you choose?",
            options: [
                {
                    label: "The friends who stayed beside you",
                    result: "The Patronus comes out warm and alive. It circles the lake and returns to you.",
                    points: 10,
                },
                {
                    label: "The moment you defeated your fear",
                    result: "The Patronus flares brighter than the sun. The fog retreats as if apologising.",
                    points: 5,
                },
            ],
        },
    },
    {
        id: "battle",
        kicker: "Chapter VII",
        title: "The Battle for Hogwarts",
        quote: "Light does not vanish. It is simply passed on.",
        icon: "castle",
        paragraphs: [
            "The sky over the castle turned crimson. Spells crossed the courtyard like falling stars and died against the stone walls.",
            "You stood on the steps of the Great Hall. Behind you were the first-years, ahead was the dark, and somewhere in between was a choice that could not be postponed.",
            "The wand grew warm in your hand. Somewhere far off a phoenix sang, and for a second it seemed that dawn was already close.",
        ],
        choice: {
            prompt: "Your last choice in this story.",
            options: [
                {
                    label: "Protect those who are weaker",
                    result: "You stand between the dark and the first-years. Dozens of wands light up behind your back.",
                    points: 10,
                },
                {
                    label: "Walk forward, toward the dark",
                    result: "You take a step forward. The dark wavers \u2014 and gives back half a step.",
                    points: 10,
                },
            ],
        },
    },
];

/* -------------------------------------------------------------------------- */
/*                            Ambient / side content                          */
/* -------------------------------------------------------------------------- */

export const PATRONUS_ANIMALS_EN = [
    { emoji: "🦌", name: "Stag" },
    { emoji: "🦦", name: "Otter" },
    { emoji: "🐺", name: "Wolf" },
    { emoji: "🦅", name: "Eagle" },
    { emoji: "🦡", name: "Badger" },
    { emoji: "🐍", name: "Serpent" },
    { emoji: "🦊", name: "Fox" },
    { emoji: "🦢", name: "Swan" },
    { emoji: "🐈", name: "Cat" },
    { emoji: "🐇", name: "Hare" },
    { emoji: "🦁", name: "Lion" },
    { emoji: "🐉", name: "Dragon" },
];

export const MARAUDER_NAMES_EN = [
    "Harry Potter",
    "Hermione Granger",
    "Ron Weasley",
    "Draco Malfoy",
    "Severus Snape",
    "Albus Dumbledore",
    "Minerva McGonagall",
    "Luna Lovegood",
    "Neville Longbottom",
    "Sirius Black",
    "Remus Lupin",
    "Peeves",
];

export const RANKS_EN = [
    { min: 0, name: "Spark" },
    { min: 30, name: "Apprentice" },
    { min: 70, name: "Spellcaster" },
    { min: 120, name: "Sorcerer" },
    { min: 150, name: "Archmage" },
];
