import { type SchemaTypeDefinition } from 'sanity'

import {blockContentType} from './blockContentType'
import {categoryType} from './categoryType'
import {postType} from './postType'
import {authorType} from './authorType'
import {technologyType} from './technologyType'
import {imageWithAspect} from './objects/imageWithAspect'
import {headingBlock} from './objects/blocks/heading'
import {paragraphBlock} from './objects/blocks/paragraph'
import {imageBlock} from './objects/blocks/image'
import {imagePairBlock} from './objects/blocks/imagePair'
import {textImageBlock} from './objects/blocks/textImage'
import {quoteBlock} from './objects/blocks/quote'
import {galleryBlock} from './objects/blocks/gallery'
import {posterGridBlock} from './objects/blocks/posterGrid'
import { subheadingBlock } from './objects/blocks/Subheading'
import { bulletListBlock } from './objects/blocks/Bulletlist'

import {project} from './documents/project'
import { testimonial } from './documents/testimonial'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    blockContentType,
    categoryType,
    postType,
    authorType,
    technologyType,
    project,
    testimonial,
    imageWithAspect,
    headingBlock,
    subheadingBlock,
    paragraphBlock,
    bulletListBlock,
    imageBlock,
    imagePairBlock,
    textImageBlock,
    quoteBlock,
    galleryBlock,
    posterGridBlock,
  ],
}