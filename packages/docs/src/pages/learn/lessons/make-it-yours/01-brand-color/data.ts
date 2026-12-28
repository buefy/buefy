export interface Throwback {
    id: number
    title: string
    year: number
    rating: number
}

export const records: Throwback[] = [
    {
        id: 1,
        title: 'The First Web Page Tour',
        year: 1991,
        rating: 9.6,
    },
    {
        id: 2,
        title: 'Dial-up Handshake Remix',
        year: 1993,
        rating: 8.7,
    },
    {
        id: 3,
        title: 'Floppy Disk Retrospective',
        year: 1987,
        rating: 7,
    },
    {
        id: 4,
        title: 'The Web Browser Wars Recap',
        year: 1997,
        rating: 10,
    },
    {
        id: 5,
        title: 'Hello, Script World',
        year: 1995,
        rating: 4.9,
    },
]
