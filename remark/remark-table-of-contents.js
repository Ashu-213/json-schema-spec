import { visit } from "unist-util-visit";
import { list, listItem } from "mdast-builder";
import { toString as nodeToString } from "mdast-util-to-string";


const defaultOptions = {
  heading: "Table of Contents",
  startDepth: 1,
  skip: []
};

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const remarkTableOfContents = (options) => (tree, file) => {
  const { heading, startDepth, skip } = { ...defaultOptions, ...options };
  const skipPattern = new RegExp(`^(${[...skip, escapeRegExp(heading)].join("|")})$`, "u");

  let insertTableOfContents;

  const tableOfContents = list("unordered");
  let currentList = tableOfContents;
  const listStack = [currentList];
  let currentDepth = startDepth;

  visit(tree, "heading", (headingNode, index, parent) => {
    const headingText = nodeToString(headingNode);

    if (headingText === heading) {
      headingNode.data ??= {};
      headingNode.data.hProperties ??= {};
      const existingClasses = headingNode.data.hProperties.className;
      headingNode.data.hProperties.className = Array.isArray(existingClasses)
        ? [...existingClasses, "toc-heading"]
        : existingClasses
          ? [existingClasses, "toc-heading"]
          : ["toc-heading"];

      tableOfContents.data = {
        hProperties: {
          className: ["toc"]
        }
      };

      insertTableOfContents = () => {
        parent.children.splice(index + 1, 0, tableOfContents);
      };
    }

    if (headingNode.depth < startDepth) {
      return;
    }

    if (skipPattern.test(headingText)) {
      return;
    }

    while (headingNode.depth > currentDepth) {
      const newList = list("unordered");
      listStack.push(newList);
      currentList.children.push(listItem(newList));
      currentList = newList;
      currentDepth++;
    }

    while (headingNode.depth < currentDepth) {
      listStack.pop();
      currentList = listStack[listStack.length - 1];
      currentDepth--;
    }

    currentList.children.push(listItem(headingNode.children));
  });

  if (insertTableOfContents) {
    insertTableOfContents();
  } else {
    file.message(`Table of Contents not added. Add a heading with the text "${heading}" or set the 'heading' option to use a different heading.`);
  }
};

export default remarkTableOfContents;
