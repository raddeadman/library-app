import { Elysia } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import * as booksService from './service';
import {
  createBookBodySchema,
  findAllQuerySchema,
  updateBookBodySchema,
} from './schemas';

export const booksModule = new Elysia({ prefix: '/books' })
  .use(currentUserPlugin)
  .get('/', ({ query }) => booksService.findAllBooks(query.search), {
    query: findAllQuerySchema,
  })
  .get('/isbn/:isbn', ({ params }) =>
    booksService.findBookAvailability(params.isbn),
  )
  .get('/:id', ({ params }) => booksService.findBookOrThrow(params.id))
  .post(
    '/',
    ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.createBook(body);
    },
    { body: createBookBodySchema },
  )
  .patch(
    '/:id',
    ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.updateBook(params.id, body);
    },
    { body: updateBookBodySchema },
  )
  .delete('/:id', ({ params, authUser }) => {
    requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
    return booksService.deleteBook(params.id);
  });
