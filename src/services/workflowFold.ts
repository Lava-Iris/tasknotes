const FOLD_DIR = "src/services/workflows";

export interface FoldWorkflowsInput {
	licenseText: string;
	sourceFiles: Record<string, string>;
	enabledPlugins: string[];
	workflowPaths: string[];
	targetClasses: string[];
}

export interface FoldWorkflowsResult {
	copied: boolean;
	stopForDecision: boolean;
	files: Record<string, string>;
	enabledPlugins: string[];
	workflowPaths: string[];
	acceptedTargetClasses: string[];
}

function licenseAllowsCopy(licenseText: string): boolean {
	const text = licenseText.toLowerCase();
	if (text.includes("no permission is granted to copy")) {
		return false;
	}
	return text.includes("permission is hereby granted") && /\bcopy\b/.test(text);
}

export function foldWorkflows(input: FoldWorkflowsInput): FoldWorkflowsResult {
	if (!licenseAllowsCopy(input.licenseText)) {
		return {
			copied: false,
			stopForDecision: true,
			files: {},
			enabledPlugins: [...input.enabledPlugins],
			workflowPaths: [...input.workflowPaths],
			acceptedTargetClasses: [...input.targetClasses],
		};
	}
	const files: Record<string, string> = {};
	for (const [name, body] of Object.entries(input.sourceFiles)) {
		files[`${FOLD_DIR}/${name}`] = body;
	}
	files[`${FOLD_DIR}/LICENSE`] = input.licenseText;
	return {
		copied: true,
		stopForDecision: false,
		files,
		enabledPlugins: input.enabledPlugins.filter((plugin) => plugin !== "tasknotes-workflows"),
		workflowPaths: [...input.workflowPaths],
		acceptedTargetClasses: [...input.targetClasses],
	};
}
