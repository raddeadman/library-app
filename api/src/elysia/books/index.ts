import { Elysia, t } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import * as booksService from './service';
import { booksModels, findAllQuerySchema } from './schemas';

export const booksModule = new Elysia({ prefix: '/books', tags: ['books'] })
  .use(currentUserPlugin)
  .use(booksModels)
  .get(
    '/',
    ({ query }) =>
      booksService.findAllBooks(query.search, query.pageSize, query.cursor),
    {
      query: findAllQuerySchema,
      response: 'BookPageDto',
      detail: { operationId: 'booksControllerFindAll' },
    },
  )
  .get(
    '/isbn/:isbn',
    ({ params }) => booksService.findBookAvailability(params.isbn),
    {
      response: 'BookAvailabilityDto',
      detail: { operationId: 'booksControllerFindByIsbn' },
    },
  )
  .get('/:id', ({ params }) => booksService.findBookOrThrow(params.id), {
    response: 'BookDto',
    detail: { operationId: 'booksControllerFindOne' },
  })
  .post(
    '/',
    ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.createBook(body);
    },
    {
      body: 'CreateBookDto',
      response: 'BookDto',
      detail: { operationId: 'booksControllerCreate' },
    },
  )
  .patch(
    '/:id',
    ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.updateBook(params.id, body);
    },
    {
      body: 'UpdateBookDto',
      response: 'BookDto',
      detail: { operationId: 'booksControllerUpdate' },
    },
  )
  .delete(
    '/:id',
    ({ params, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return booksService.deleteBook(params.id);
    },
    {
      response: t.Void(),
      detail: { operationId: 'booksControllerRemove' },
    },
  );
