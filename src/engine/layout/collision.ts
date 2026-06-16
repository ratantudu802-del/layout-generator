import type { DocumentSize } from "@/entities/document/documentTypes";
import type { LayoutBox } from "@/entities/element/elementTypes";

export const doBoxesOverlap = (
  firstBox: LayoutBox,
  secondBox: LayoutBox,
  gap = 0
): boolean =>
  firstBox.x < secondBox.x + secondBox.width + gap &&
  firstBox.x + firstBox.width + gap > secondBox.x &&
  firstBox.y < secondBox.y + secondBox.height + gap &&
  firstBox.y + firstBox.height + gap > secondBox.y;

export const isBoxInsidePage = (
  box: LayoutBox,
  pageSize: DocumentSize
): boolean =>
  box.x >= 0 &&
  box.y >= 0 &&
  box.x + box.width <= pageSize.width &&
  box.y + box.height <= pageSize.height;

export const hasOverlaps = (boxes: LayoutBox[], gap = 0): boolean => {
  for (let firstIndex = 0; firstIndex < boxes.length; firstIndex += 1) {
    for (
      let secondIndex = firstIndex + 1;
      secondIndex < boxes.length;
      secondIndex += 1
    ) {
      if (doBoxesOverlap(boxes[firstIndex], boxes[secondIndex], gap)) {
        return true;
      }
    }
  }

  return false;
};

export const isLayoutValid = (
  boxes: LayoutBox[],
  pageSize: DocumentSize,
  gap = 0
): boolean =>
  boxes.every((box) => isBoxInsidePage(box, pageSize)) &&
  !hasOverlaps(boxes, gap);
