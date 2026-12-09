// The playable stories: id → title and page. Shared by the server, the catalog and the join page.
export const giochi={
 inquilini:{title:'Gli inquilini',page:'inquilini.html'},
 negativo:{title:'Il negativo',page:'negativo.html'},
 marea:{title:'La bassa marea',page:'marea.html'},
 onda:{title:'Fuori onda',page:'onda.html'}
}
export const pages=Object.values(giochi).map(g=>g.page)
