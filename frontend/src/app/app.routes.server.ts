import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'booking/summary',
    renderMode: RenderMode.Client,
  },
  {
    path: 'history',
    renderMode: RenderMode.Client,
  },
  {
    path: 'hotel/:id',
    renderMode: RenderMode.Client,
  },
  {
    path: 'host/:id',
    renderMode: RenderMode.Client,
  },
  {
    path: 'favorites',
    renderMode: RenderMode.Client,
  },
  {
    path: 'admin/hotels/edit/:id',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
