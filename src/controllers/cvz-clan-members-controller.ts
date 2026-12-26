import type { CvzClanMembersControllerDependencies, CreateCvzClanMemberHandler, UpdateCvzClanMemberHandler } from "../types/cvz-clan-members/cvz-clan-members-controller.js";
import CvzClanMembersSchema from "../schemas/cvz-clan-members-schema.js";
import idSchema from "../schemas/common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * Clan members controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class CvzClanMembersController {
    private readonly cvzClanMembersFacade: CvzClanMembersControllerDependencies["cvzClanMembersFacade"];

    constructor({ cvzClanMembersFacade }: CvzClanMembersControllerDependencies) {
        this.cvzClanMembersFacade = cvzClanMembersFacade;
    }

    create: CreateCvzClanMemberHandler = async ({ body }, res) => {
        const member = validateData(body, CvzClanMembersSchema.getCreateSchema());
        res.status(201).json(await this.cvzClanMembersFacade.create({ member }));
    };

    update: UpdateCvzClanMemberHandler = async ({ params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, CvzClanMembersSchema.getUpdateSchema());
        res.json(await this.cvzClanMembersFacade.update({ userId: id, data }));
    };
}
