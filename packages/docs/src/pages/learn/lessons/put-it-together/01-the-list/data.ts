export type Role = 'Host' | 'Producer' | 'Engineer'

export interface Member {
    id: number
    name: string
    email: string
    role: Role
    joined: string
}

export const crew: Member[] = [
    {
        id: 1,
        name: 'Mariana Duarte',
        email: 'mariana@example.com',
        role: 'Host',
        joined: '2019-03-04',
    },
    {
        id: 2,
        name: 'Piotr Wilk',
        email: 'piotr@example.com',
        role: 'Engineer',
        joined: '2016-09-12',
    },
    {
        id: 3,
        name: 'Keiko Mori',
        email: 'keiko@example.com',
        role: 'Producer',
        joined: '2021-01-18',
    },
    {
        id: 4,
        name: 'Hannah Lindqvist',
        email: 'hannah@example.com',
        role: 'Producer',
        joined: '2023-08-21',
    },
    {
        id: 5,
        name: 'Joan Okafor',
        email: 'joan@example.com',
        role: 'Host',
        joined: '2017-02-06',
    },
    {
        id: 6,
        name: 'Ruben Ortega',
        email: 'ruben@example.com',
        role: 'Engineer',
        joined: '2020-11-02',
    },
    {
        id: 7,
        name: 'Meera Iyer',
        email: 'meera@example.com',
        role: 'Host',
        joined: '2021-01-18',
    },
    {
        id: 8,
        name: 'Ibrahim Sesay',
        email: 'ibrahim@example.com',
        role: 'Host',
        joined: '2018-06-30',
    },
]
