import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { books, credentials, RoleName, roles, userRoles, users } from '../src/drizzle/schema';
import { db } from '../src/elysia/db';
import * as usersService from '../src/elysia/users/service';

async function upsertRole(name: RoleName) {
  await db.insert(roles).values({ name }).onConflictDoNothing({ target: roles.name });
  const [role] = await db.select().from(roles).where(eq(roles.name, name));
  return role;
}

async function upsertUser(
  name: string,
  email: string,
  phone: string,
  username: string,
  password: string,
  roleRecords: { id: string; name: RoleName }[],
) {
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!existing) {
    const [firstRole, ...restRoles] = roleRecords;
    const created = await usersService.createUser({
      name,
      email,
      phone,
      username,
      password,
      role: firstRole.name,
    });
    if (restRoles.length > 0) {
      await db
        .insert(userRoles)
        .values(restRoles.map((role) => ({ userId: created.id, roleId: role.id })))
        .onConflictDoNothing({ target: [userRoles.userId, userRoles.roleId] });
    }
    return created;
  }

  await db.update(users).set({ phone }).where(eq(users.id, existing.id));
  const passwordHash = await usersService.hashPassword(password);
  await db
    .insert(credentials)
    .values({ userId: existing.id, username, passwordHash })
    .onConflictDoUpdate({ target: credentials.userId, set: { username, passwordHash } });
  await db
    .insert(userRoles)
    .values(roleRecords.map((role) => ({ userId: existing.id, roleId: role.id })))
    .onConflictDoNothing({ target: [userRoles.userId, userRoles.roleId] });

  return existing;
}

// Mirrors web/src/data/books.ts — the ISBN catalog behind the circular gallery.
const CATALOG: { isbn: string; title: string; author: string }[] = [
  { isbn: '9789999589604', title: 'To Kill a Mockingbird', author: 'Harper Lee' },
  { isbn: '9781405862417', title: '1984', author: 'George Orwell' },
  { isbn: '9781652775980', title: 'Animal Farm', author: 'George Orwell' },
  { isbn: '9780545206785', title: 'Pride and Prejudice', author: 'Jane Austen' },
  { isbn: '9781101908297', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald' },
  { isbn: '9789685146029', title: 'Brave New World', author: 'Aldous Huxley' },
  { isbn: '9780241988794', title: 'The Catcher in the Rye', author: 'J. D. Salinger' },
  { isbn: '9780008303693', title: 'Fahrenheit 451', author: 'Ray Bradbury' },
  { isbn: '9783423240321', title: 'Jane Eyre', author: 'Charlotte Bronte' },
  { isbn: '9780142423295', title: 'Wuthering Heights', author: 'Emily Bronte' },
  { isbn: '9788324410996', title: 'The Hobbit', author: 'J. R. R. Tolkien' },
  { isbn: '9780395595114', title: 'The Lord of the Rings', author: 'J. R. R. Tolkien' },
  { isbn: '9788439596202', title: 'The Fellowship of the Ring', author: 'J. R. R. Tolkien' },
  { isbn: '9781546522225', title: 'Moby Dick', author: 'Herman Melville' },
  { isbn: '9783458344575', title: 'War and Peace', author: 'Leo Tolstoy' },
  { isbn: '9788497941648', title: 'Anna Karenina', author: 'Leo Tolstoy' },
  { isbn: '9781435131828', title: 'Crime and Punishment', author: 'Fyodor Dostoevsky' },
  { isbn: '9781731705525', title: 'The Brothers Karamazov', author: 'Fyodor Dostoevsky' },
  { isbn: '9789389206753', title: 'The Idiot', author: 'Fyodor Dostoevsky' },
  { isbn: '9780141881201', title: 'Great Expectations', author: 'Charles Dickens' },
  { isbn: '9780195854527', title: 'A Tale of Two Cities', author: 'Charles Dickens' },
  { isbn: '9782894950364', title: 'Oliver Twist', author: 'Charles Dickens' },
  { isbn: '9781603120555', title: 'David Copperfield', author: 'Charles Dickens' },
  { isbn: '9781565118133', title: 'The Adventures of Huckleberry Finn', author: 'Mark Twain' },
  { isbn: '9781499172645', title: 'The Adventures of Tom Sawyer', author: 'Mark Twain' },
  { isbn: '9780460875288', title: 'Frankenstein', author: 'Mary Shelley' },
  { isbn: '9781434499936', title: 'Dracula', author: 'Bram Stoker' },
  { isbn: '9780451530455', title: 'The Picture of Dorian Gray', author: 'Oscar Wilde' },
  { isbn: '9780141392608', title: 'Les Miserables', author: 'Victor Hugo' },
  { isbn: '9781626927353', title: 'The Count of Monte Cristo', author: 'Alexandre Dumas' },
  { isbn: '9789620830150', title: 'The Three Musketeers', author: 'Alexandre Dumas' },
  { isbn: '9781379865629', title: 'Don Quixote', author: 'Miguel de Cervantes' },
  { isbn: '9780393041330', title: 'The Odyssey', author: 'Homer' },
  { isbn: '9781774530221', title: 'The Iliad', author: 'Homer' },
  { isbn: '9783518059364', title: 'Ulysses', author: 'James Joyce' },
  { isbn: '9781521867372', title: 'A Portrait of the Artist as a Young Man', author: 'James Joyce' },
  { isbn: '9780460872928', title: 'Heart of Darkness', author: 'Joseph Conrad' },
  { isbn: '9788481302066', title: 'Lord of the Flies', author: 'William Golding' },
  { isbn: '9788420609256', title: 'The Grapes of Wrath', author: 'John Steinbeck' },
  { isbn: '9788431635596', title: 'Of Mice and Men', author: 'John Steinbeck' },
  { isbn: '9780141394893', title: 'East of Eden', author: 'John Steinbeck' },
  { isbn: '9780582782242', title: 'The Old Man and the Sea', author: 'Ernest Hemingway' },
  { isbn: '9788422610373', title: 'For Whom the Bell Tolls', author: 'Ernest Hemingway' },
  { isbn: '9780684801469', title: 'A Farewell to Arms', author: 'Ernest Hemingway' },
  { isbn: '9780330105514', title: 'The Sun Also Rises', author: 'Ernest Hemingway' },
  { isbn: '9780385312080', title: 'Slaughterhouse-Five', author: 'Kurt Vonnegut' },
  { isbn: '9785170608171', title: "Cat's Cradle", author: 'Kurt Vonnegut' },
  { isbn: '9780099466161', title: 'Catch-22', author: 'Joseph Heller' },
  { isbn: '9781481518468', title: 'One Hundred Years of Solitude', author: 'Gabriel Garcia Marquez' },
  { isbn: '9783833301490', title: 'The Kite Runner', author: 'Khaled Hosseini' },
  { isbn: '9781442364196', title: 'A Thousand Splendid Suns', author: 'Khaled Hosseini' },
  { isbn: '9780606269315', title: 'Life of Pi', author: 'Yann Martel' },
  { isbn: '9780007423200', title: 'The Alchemist', author: 'Paulo Coelho' },
  { isbn: '9786053483250', title: 'The Book Thief', author: 'Markus Zusak' },
  { isbn: '9788499300023', title: 'The Road', author: 'Cormac McCarthy' },
  { isbn: '9781529077162', title: 'Blood Meridian', author: 'Cormac McCarthy' },
  { isbn: '9785699874958', title: 'Beloved', author: 'Toni Morrison' },
  { isbn: '9782264026200', title: 'Song of Solomon', author: 'Toni Morrison' },
  { isbn: '9780679723134', title: 'Invisible Man', author: 'Ralph Ellison' },
  { isbn: '9780060838676', title: 'Their Eyes Were Watching God', author: 'Zora Neale Hurston' },
  { isbn: '9781568653501', title: 'The Color Purple', author: 'Alice Walker' },
  { isbn: '9781984899668', title: "The Handmaid's Tale", author: 'Margaret Atwood' },
  { isbn: '9781844080564', title: 'Oryx and Crake', author: 'Margaret Atwood' },
  { isbn: '9781471853647', title: 'Never Let Me Go', author: 'Kazuo Ishiguro' },
  { isbn: '9788806134815', title: 'The Remains of the Day', author: 'Kazuo Ishiguro' },
  { isbn: '9780099555551', title: 'Atonement', author: 'Ian McEwan' },
  { isbn: '9780812979657', title: 'The God of Small Things', author: 'Arundhati Roy' },
  { isbn: '9782259186681', title: "Midnight's Children", author: 'Salman Rushdie' },
  { isbn: '9782708701915', title: 'Things Fall Apart', author: 'Chinua Achebe' },
  { isbn: '9780307744661', title: 'Norwegian Wood', author: 'Haruki Murakami' },
  { isbn: '9780486290300', title: 'The Metamorphosis', author: 'Franz Kafka' },
  { isbn: '9780955285691', title: 'The Trial', author: 'Franz Kafka' },
  { isbn: '9781400042555', title: 'The Plague', author: 'Albert Camus' },
  { isbn: '9781839642401', title: 'Nineteen Eighty-Four', author: 'George Orwell' },
  { isbn: '9788381881654', title: 'Dune', author: 'Frank Herbert' },
  { isbn: '9780345336279', title: 'Foundation', author: 'Isaac Asimov' },
  { isbn: '9789031502004', title: 'I, Robot', author: 'Isaac Asimov' },
  { isbn: '9786155514142', title: 'The Martian', author: 'Andy Weir' },
  { isbn: '9780307887436', title: 'Ready Player One', author: 'Ernest Cline' },
  { isbn: '9783608504880', title: 'Neuromancer', author: 'William Gibson' },
  { isbn: '9783442424504', title: 'Snow Crash', author: 'Neal Stephenson' },
  { isbn: '9788419206671', title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin' },
  { isbn: '9781574535587', title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin' },
  { isbn: '9780385365925', title: "The Hitchhiker's Guide to the Galaxy", author: 'Douglas Adams' },
  { isbn: '9782075094450', title: "Harry Potter and the Philosopher's Stone", author: 'J. K. Rowling' },
  { isbn: '9780439451932', title: 'Harry Potter and the Chamber of Secrets', author: 'J. K. Rowling' },
  { isbn: '9781781105665', title: 'Harry Potter and the Prisoner of Azkaban', author: 'J. K. Rowling' },
  { isbn: '9788544102923', title: 'A Game of Thrones', author: 'George R. R. Martin' },
  { isbn: '9780575116719', title: 'The Name of the Wind', author: 'Patrick Rothfuss' },
  { isbn: '9781250267177', title: 'Mistborn', author: 'Brandon Sanderson' },
  { isbn: '9783453317109', title: 'The Way of Kings', author: 'Brandon Sanderson' },
  { isbn: '9780694525492', title: 'American Gods', author: 'Neil Gaiman' },
  { isbn: '9780062934918', title: 'Good Omens', author: 'Neil Gaiman' },
  { isbn: '9788498159943', title: 'The Shining', author: 'Stephen King' },
  { isbn: '9781982127794', title: 'It', author: 'Stephen King' },
  { isbn: '9788845212178', title: 'The Stand', author: 'Stephen King' },
  { isbn: '9780349019253', title: 'Rebecca', author: 'Daphne du Maurier' },
  { isbn: '9780307588388', title: 'Gone Girl', author: 'Gillian Flynn' },
  { isbn: '9788497870801', title: 'The Da Vinci Code', author: 'Dan Brown' },
  { isbn: '9786287574632', title: 'And Then There Were None', author: 'Agatha Christie' },
  { isbn: '9782702478448', title: 'Murder on the Orient Express', author: 'Agatha Christie' },
  { isbn: '9782259025935', title: 'The Secret History', author: 'Donna Tartt' },
  { isbn: '9788467261240', title: 'The Goldfinch', author: 'Donna Tartt' },
  { isbn: '9788433930149', title: 'A Confederacy of Dunces', author: 'John Kennedy Toole' },
  { isbn: '9788423991235', title: 'The Bell Jar', author: 'Sylvia Plath' },
  { isbn: '9780140274158', title: 'On the Road', author: 'Jack Kerouac' },
  { isbn: '9782226479822', title: 'Sapiens', author: 'Yuval Noah Harari' },
  { isbn: '9780593105320', title: 'Educated', author: 'Tara Westover' },
];

async function main() {
  const adminRole = await upsertRole(RoleName.ADMIN);
  const librarianRole = await upsertRole(RoleName.LIBRARIAN);
  const userRole = await upsertRole(RoleName.USER);

  await upsertUser('Alice Admin', 'admin@example.com', '+1 (555) 010-1001', 'admin', 'admin123', [adminRole]);
  await upsertUser(
    'Lucas Librarian',
    'librarian@example.com',
    '+1 (555) 010-1002',
    'librarian',
    'librarian123',
    [librarianRole],
  );
  await upsertUser('Uma User', 'user@example.com', '+1 (555) 010-1003', 'user', 'user123', [userRole]);
  await upsertUser(
    'Mia Multirole',
    'multirole@example.com',
    '+1 (555) 010-1004',
    'multirole',
    'multirole123',
    [adminRole, librarianRole],
  );

  for (const book of CATALOG) {
    await db
      .insert(books)
      .values({ ...book, copies: 2 })
      .onConflictDoUpdate({ target: books.isbn, set: { title: book.title, author: book.author } });
  }

  console.log('Seed complete:');
  console.log('  admin@example.com    / username: admin      / password: admin123');
  console.log('  librarian@example.com/ username: librarian  / password: librarian123');
  console.log('  user@example.com     / username: user       / password: user123');
  console.log('  multirole@example.com/ username: multirole  / password: multirole123 (ADMIN+LIBRARIAN)');
  console.log(`  ${CATALOG.length} books upserted into the catalog`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .then(() => process.exit(0));
