import { api } from '@/app/api.js';

const LIST = { type: 'Original', id: 'LIST' };
// Price and delivery live on the shop's offering, so the own shop changes too.
const changed = (result, error, arg) =>
  error && error.status !== 409
    ? []
    : [
        LIST,
        { type: 'Original', id: arg?.id ?? result?.id },
        { type: 'Shop', id: 'ME' },
        { type: 'Shop', id: 'PUBLIC' },
        { type: 'Design', id: arg?.id ?? result?.id },
      ];

/** The crocheter's own original designs (GET/POST /designs/mine and friends). */
export const originalsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Cards with status, visibility, review, patternPrivate, price, deliveryDays, inShop. */
    listMyDesigns: build.query({
      query: () => '/designs/mine',
      transformResponse: (items) => (Array.isArray(items) ? items : []),
      providesTags: (result) => [
        LIST,
        ...(result ?? []).map((d) => ({ type: 'Original', id: d.id })),
      ],
    }),
    /** Everything the editor needs, in the stored shape, plus price / deliveryDays / inShop. */
    getMyDesign: build.query({
      query: (id) => `/designs/mine/${encodeURIComponent(id)}`,
      providesTags: (result, error, id) => [{ type: 'Original', id }],
    }),
    createMyDesign: build.mutation({
      query: (body) => ({ url: '/designs/mine', method: 'POST', body }),
      invalidatesTags: changed,
    }),
    updateMyDesign: build.mutation({
      query: ({ id, body }) => ({
        url: `/designs/mine/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: changed,
    }),
    /** 409 DESIGN_IN_USE once there are orders or other shops offer it. */
    deleteMyDesign: build.mutation({
      query: ({ id }) => ({ url: `/designs/mine/${encodeURIComponent(id)}`, method: 'DELETE' }),
      invalidatesTags: changed,
    }),
    /** Sends a published design with a photo to the admin's review queue. */
    shareMyDesign: build.mutation({
      query: ({ id }) => ({ url: `/designs/mine/${encodeURIComponent(id)}/share`, method: 'POST' }),
      invalidatesTags: changed,
    }),
  }),
});

export const {
  useListMyDesignsQuery,
  useGetMyDesignQuery,
  useCreateMyDesignMutation,
  useUpdateMyDesignMutation,
  useDeleteMyDesignMutation,
  useShareMyDesignMutation,
} = originalsApi;
