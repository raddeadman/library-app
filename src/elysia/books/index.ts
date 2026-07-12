import { Elysia, t } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import * as booksService from './service';
import {
  bookAvailabilitySchema,
  bookSchema,
  createBookBodySchema,
  findAllQuerySchema,
  updateBookBodySchema,
} from './schemas';

export const booksModule = new Elysia({ prefix: '/books', tags: ['books'] })
  .use(currentUserPlugin)
  .get('/', ({ query }) => booksService.findAllBooks(query.search), {
    query: findAllQuerySchema,
    response: t.Array(bookSchema),
  })
  .get(
    '/isbn/:isbn',
    ({ params }) => booksService.findBookAvailability(params.isbn),
    { response: bookAvailabilitySchema },
  )
  .get('/:id', ({ params }) => booksService.findBookOrThrow(params.id), {
    response: bookSchema,
  })
  .post(
    '/',
    ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.createBook(body);
    },
    { body: createBookBodySchema, response: bookSchema },
  )
  .patch(
    '/:id',
    ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.updateBook(params.id, body);
    },
    { body: updateBookBodySchema, response: bookSchema },
  )
  .delete(
    '/:id',
    ({ params, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.deleteBook(params.id);
    },
    { response: t.Void() },
  );
