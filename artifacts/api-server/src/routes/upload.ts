import { Router, type IRouter } from "express";
import { v2 as cloudinary } from "cloudinary";
import { UploadFileBody } from "@workspace/api-zod";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const router: IRouter = Router();

router.post("/upload", async (req, res): Promise<void> => {
  const parsed = UploadFileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { data, folder } = parsed.data;

  const result = await cloudinary.uploader.upload(data, {
    folder: `cloud-recon/${folder}`,
    resource_type: "auto",
  });

  res.json({
    url: result.secure_url,
    publicId: result.public_id,
  });
});

export default router;
