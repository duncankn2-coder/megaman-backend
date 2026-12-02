import { GlobalConfig } from 'payload';
import { revalidateFrontend } from '../utils/revalidateFrontend';
import {
  HeroBlock,
  CategoriesGridBlock,
  EditorialBlock,
  HighlightProductsBlock,
  InspirationBlock,
  NewsBlock,
  Html5EmbedBlock,
} from '../blocks/layoutBlocks';

export const HomePage: GlobalConfig = {
  slug: 'home-page',
  label: 'Home Page Configuration',
  access: {
    read: () => true, // Anyone can read
    update: ({ req }) => !!req.user, // Only authenticated users can edit
  },
  hooks: {
    afterChange: [
      async () => {
        await revalidateFrontend(['/']);
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'international',
          label: 'International Site (megaman.cc)',
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              label: 'Page Layout Sections',
              blocks: [
                HeroBlock,
                CategoriesGridBlock,
                EditorialBlock,
                HighlightProductsBlock,
                InspirationBlock,
                NewsBlock,
                Html5EmbedBlock,
              ],
            },
          ],
        },
        {
          name: 'hk',
          label: 'Hong Kong Site (hk.megaman.cc)',
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              label: 'Page Layout Sections',
              blocks: [
                HeroBlock,
                CategoriesGridBlock,
                EditorialBlock,
                HighlightProductsBlock,
                InspirationBlock,
                NewsBlock,
                Html5EmbedBlock,
              ],
            },
          ],
        },
        {
          name: 'uk',
          label: 'United Kingdom Site (uk.megaman.cc)',
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              label: 'Page Layout Sections',
              blocks: [
                HeroBlock,
                CategoriesGridBlock,
                EditorialBlock,
                HighlightProductsBlock,
                InspirationBlock,
                NewsBlock,
                Html5EmbedBlock,
              ],
            },
          ],
        },
      ],
    },
  ],
};
