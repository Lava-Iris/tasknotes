import fs from "fs";
import path from "path";

const xmlPath = path.resolve(__dirname, "../../../../../../0_Home/tasker.xml");
const inVault = fs.existsSync(xmlPath);

(inVault ? describe : describe.skip)("Tasker widget views", () => {
	it("keeps the existing widget scene and its control", () => {
		const xml = fs.readFileSync(xmlPath, "utf8");

		expect(xml).toContain('<Scene sr="sceneTest">');
		expect(xml).toContain("<nme>Test</nme>");
		expect(xml).toContain(">In shorts</Str>");
	});
});
