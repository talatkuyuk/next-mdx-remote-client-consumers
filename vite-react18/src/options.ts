import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";

export function options() {
  return {
    parseFrontmatter: true,
    scope: { bar: "ipikuka" },
    mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeSlug] },
  };
}
