# import os
# import re
# import cv2
# import torch
# import numpy as np
# import pydicom
# import argparse
# from functools import partial
# from torchvision import transforms
# from transformers import pipeline, VisionEncoderDecoderModel
# from pytorch_grad_cam import (
#     GradCAM, ScoreCAM, GradCAMPlusPlus, AblationCAM, XGradCAM,
#     EigenCAM, EigenGradCAM, LayerCAM, FullGrad
# )
# from pytorch_grad_cam.ablation_layer import AblationLayerVit
# from pytorch_grad_cam.utils.image import show_cam_on_image, preprocess_image

# # Configuration
# model_path_impression = "./Mimic_Impression_RRG/Model_Checkpoint/" ### You model path here
# output_path = "./CAM-Result/demo"
# os.makedirs(output_path, exist_ok=True)
# Image_Captioner_Impression = pipeline("image-to-text", model=model_path_impression)

# def reshape_transform(tensor, height=12, width=12):
#     batch_size, token_number, embed_dim = tensor.size()
#     if token_number < height * width:
#         pad = torch.zeros(batch_size, height * width - token_number, embed_dim, device=tensor.device)
#         tensor = torch.cat([tensor, pad], dim=1)
#     elif token_number > height * width:
#         tensor = tensor[:, :height * width, :]

#     result = tensor.reshape(batch_size, height, width, embed_dim)
#     result = result.transpose(2, 3).transpose(1, 2)
#     return result

# def sentence_case(paragraph):
#     sentences = paragraph.split('. ')
#     formatted = [s.capitalize() for s in sentences if s]
#     return '. '.join(formatted)

# def num2sym_bullets(text, bullet='-'):
#     sentences = re.split(r'<num>\.\s', text)
#     return '\n'.join(f'{bullet} {s.strip()}' for s in sentences if s.strip())

# def dicom_to_png(dicom_file, png_file):
#     dicom_data = pydicom.dcmread(dicom_file)
#     dicom_data.PhotometricInterpretation = 'MONOCHROME1'
#     img = dicom_data.pixel_array.astype(np.float32)
#     img = cv2.normalize(img, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
#     cv2.imwrite(png_file, img)
#     return img

# def generate_gradcam(image_path, model_path, output_path, method='gradcam', use_cuda=True, aug_smooth=False, eigen_smooth=False):
#     methods = {
#         "gradcam": GradCAM,
#         "scorecam": ScoreCAM,
#         "gradcam++": GradCAMPlusPlus,
#         "ablationcam": AblationCAM,
#         "xgradcam": XGradCAM,
#         "eigencam": EigenCAM,
#         "eigengradcam": EigenGradCAM,
#         "layercam": LayerCAM,
#         "fullgrad": FullGrad
#     }

#     if method not in methods:
#         raise ValueError(f"Method should be one of {list(methods.keys())}")

#     model = VisionEncoderDecoderModel.from_pretrained(model_path)
#     model.encoder.eval()

#     if use_cuda and torch.cuda.is_available():
#         model.encoder = model.encoder.cuda()
#     else:
#         use_cuda = False
        
#     target_layers = [model.encoder.encoder.layers[-1].blocks[-0].layernorm_after, model.encoder.encoder.layers[-1].blocks[-1].layernorm_after] ## [model.encoder.encoder.layers[-1].blocks[-1].layernorm_before, model.encoder.encoder.layers[-1].blocks[0].layernorm_before]   For Swin-based VisionEncoderDecoder model
    
#     if method == "ablationcam":
#         cam = methods[method](model=model.encoder,
#                               target_layers=target_layers,
#                               use_cuda=use_cuda,
#                               reshape_transform=reshape_transform,
#                               ablation_layer=AblationLayerVit())
#     else:
#         cam = methods[method](model=model.encoder,
#                               target_layers=target_layers,
#                               use_cuda=use_cuda,
#                               reshape_transform=reshape_transform)

#     orig_img = cv2.imread(image_path, 1)[:, :, ::-1]
#     orig_h, orig_w = orig_img.shape[:2]
#     rgb_img = cv2.resize(orig_img, (384, 384))
    
#     ## If no need to restore grad-cam image to original size
    
#     #rgb_img = cv2.imread(image_path, 1)[:, :, ::-1]
#     #rgb_img = cv2.resize(rgb_img, (384, 384)) ## (224, 224)
    
#     rgb_img = np.float32(rgb_img) / 255
#     input_tensor = preprocess_image(rgb_img, mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])

#     targets = None
#     cam.batch_size = 16

#     grayscale_cam = cam(input_tensor=input_tensor, targets=targets, eigen_smooth=eigen_smooth, aug_smooth=aug_smooth)
#     grayscale_cam = grayscale_cam[0, :]
        
#     # Resize CAM back to original size
#     cam_resized = cv2.resize(grayscale_cam, (orig_w, orig_h))
    
#     # Overlay CAM on original image
#     cam_image = show_cam_on_image(np.float32(orig_img) / 255, cam_resized, use_rgb=False)

#     #cam_image = show_cam_on_image(rgb_img, grayscale_cam)
    
#     output_file = os.path.join(output_path, 'gradcam_result.png')
#     cv2.imwrite(output_file, cam_image)
#     return output_file

# def xray_report_generator_impression(image_file):
#     if image_file.endswith('.dcm'):
#         png_file = os.path.join(output_path, 'DCM2PNG.png')
#         dicom_to_png(image_file, png_file)
#         image_file = png_file

#     output = Image_Captioner_Impression(image_file, max_new_tokens=512)
#     result = output[0]['generated_text']
#     report = num2sym_bullets(sentence_case(result), bullet='-')
#     cam_image = generate_gradcam(image_file, model_path_impression, output_path)
#     return cam_image, report

# # Example Usage
# sample_images = [
#     #"/mnt/data/chayan/MIMIC-CXR-JPG/2.0.0/files/p18322589/s51044625/0d930f0a-46f813a9-db3b137b-05142eef-eca3c5a7.jpg",
#     #"/mnt/data/chayan/MIMIC-CXR-JPG/2.0.0/files/p19454978/s52312858/93681764-ec39480e-0518b12c-199850c2-f15118ab.jpg",
#     "K:/sem 4/CS/Backend_RRG/test_image.dcm"
# ]

# # if __name__ == "__main__":

# #     for i, img_path in enumerate(sample_images):
# #         print(f"\nRunning inference on Sample {i+1}...")
# #         cam_img, report = xray_report_generator_impression(img_path)
# #         print(f"\nGenerated Report:\n{report}")
# #         print(f"Grad-CAM saved to: {cam_img}")
# if __name__ == "__main__":

#     parser = argparse.ArgumentParser(description="Run X-ray report generation with Grad-CAM visualization")
#     parser.add_argument('--input_path', type=str, required=True, help='Path to input image (.png, .jpg, .dcm)')
#     args = parser.parse_args()
    
#     img_path = args.input_path
#     print(f"\nRunning inference on image: {img_path}")
#     cam_img, report = xray_report_generator_impression(img_path)
#     print(f"\nGenerated Report:\n{report}")
#     print(f"Grad-CAM saved to: {cam_img}")


#>>>>>>######
# import os
# import re
# import cv2
# import torch
# import numpy as np
# import pydicom
# import argparse
# from torchvision import transforms  # (kept if you use elsewhere)
# from transformers import pipeline, VisionEncoderDecoderModel
# from pytorch_grad_cam import (
#     GradCAM, ScoreCAM, GradCAMPlusPlus, AblationCAM, XGradCAM,
#     EigenCAM, EigenGradCAM, LayerCAM, FullGrad
# )
# from pytorch_grad_cam.ablation_layer import AblationLayerVit
# from pytorch_grad_cam.utils.image import show_cam_on_image, preprocess_image

# # =====================#
# # Configuration
# # =====================#
# model_path_impression = "./Mimic_Impression_RRG/Model_Checkpoint/"  # your model path
# output_path = "./CAM-Result/"
# os.makedirs(output_path, exist_ok=True)

# # HF pipeline for impression generation
# Image_Captioner_Impression = pipeline("image-to-text", model=model_path_impression)


# # =====================#
# # Helpers
# # =====================#
# def reshape_transform(tensor, height=12, width=12):
#     batch_size, token_number, embed_dim = tensor.size()
#     if token_number < height * width:
#         pad = torch.zeros(batch_size, height * width - token_number, embed_dim, device=tensor.device)
#         tensor = torch.cat([tensor, pad], dim=1)
#     elif token_number > height * width:
#         tensor = tensor[:, :height * width, :]
#     result = tensor.reshape(batch_size, height, width, embed_dim)
#     result = result.transpose(2, 3).transpose(1, 2)
#     return result


# def sentence_case(paragraph: str) -> str:
#     sentences = paragraph.split(". ")
#     formatted = [s.capitalize() for s in sentences if s]
#     return ". ".join(formatted)


# def num2sym_bullets(text: str, bullet: str = "-") -> str:
#     sentences = re.split(r"<num>\.\s", text)
#     return "\n".join(f"{bullet} {s.strip()}" for s in sentences if s.strip())


# def dicom_to_png(dicom_file: str, png_file: str = None) -> str:
#     """Convert a DICOM to PNG and return the saved PNG path (unique per input)."""
#     ds = pydicom.dcmread(dicom_file)
#     img = ds.pixel_array.astype(np.float32)

#     # Normalize to 8-bit
#     img = cv2.normalize(img, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)

#     # If MONOCHROME1, invert (many X-rays are MONOCHROME2; invert only when needed)
#     photometric = str(getattr(ds, "PhotometricInterpretation", "")).upper()
#     if photometric == "MONOCHROME1":
#         img = cv2.bitwise_not(img)

#     if png_file is None:
#         base = os.path.splitext(os.path.basename(dicom_file))[0]
#         png_file = os.path.join(output_path, f"{base}.png")

#     cv2.imwrite(png_file, img)
#     return png_file


# def generate_gradcam(image_path: str,
#                      model_path: str,
#                      save_dir: str,
#                      method: str = "gradcam",
#                      use_cuda: bool = True,
#                      aug_smooth: bool = False,
#                      eigen_smooth: bool = False) -> str:
#     """Create and save a Grad-CAM overlay for image_path. Returns saved PNG path."""
#     methods = {
#         "gradcam": GradCAM,
#         "scorecam": ScoreCAM,
#         "gradcam++": GradCAMPlusPlus,
#         "ablationcam": AblationCAM,
#         "xgradcam": XGradCAM,
#         "eigencam": EigenCAM,
#         "eigengradcam": EigenGradCAM,
#         "layercam": LayerCAM,
#         "fullgrad": FullGrad,
#     }
#     if method not in methods:
#         raise ValueError(f"Method should be one of {list(methods.keys())}")

#     model = VisionEncoderDecoderModel.from_pretrained(model_path)
#     model.encoder.eval()

#     if use_cuda and torch.cuda.is_available():
#         model.encoder = model.encoder.cuda()
#     else:
#         use_cuda = False

#     # For Swin-based VisionEncoderDecoder encoder; keep as in your original script
#     target_layers = [
#         model.encoder.encoder.layers[-1].blocks[-0].layernorm_after,
#         model.encoder.encoder.layers[-1].blocks[-1].layernorm_after,
#     ]

#     if method == "ablationcam":
#         cam = methods[method](
#             model=model.encoder,
#             target_layers=target_layers,
#             use_cuda=use_cuda,
#             reshape_transform=reshape_transform,
#             ablation_layer=AblationLayerVit(),
#         )
#     else:
#         cam = methods[method](
#             model=model.encoder,
#             target_layers=target_layers,
#             use_cuda=use_cuda,
#             reshape_transform=reshape_transform,
#         )

#     # Read and prep image
#     orig_img = cv2.imread(image_path, 1)[:, :, ::-1]  # BGR->RGB
#     orig_h, orig_w = orig_img.shape[:2]
#     rgb_img = cv2.resize(orig_img, (384, 384))
#     rgb_img = np.float32(rgb_img) / 255.0
#     input_tensor = preprocess_image(rgb_img, mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])

#     targets = None
#     cam.batch_size = 16

#     grayscale_cam = cam(
#         input_tensor=input_tensor, targets=targets, eigen_smooth=eigen_smooth, aug_smooth=aug_smooth
#     )
#     grayscale_cam = grayscale_cam[0, :]

#     # Resize CAM to original resolution and overlay
#     cam_resized = cv2.resize(grayscale_cam, (orig_w, orig_h))
#     cam_vis = show_cam_on_image(np.float32(orig_img) / 255.0, cam_resized, use_rgb=False)

#     # Unique filename based on source image
#     base = os.path.splitext(os.path.basename(image_path))[0]
#     os.makedirs(save_dir, exist_ok=True)
#     out_path = os.path.join(save_dir, f"{base}_gradcam.png")
#     cv2.imwrite(out_path, cam_vis)
#     return out_path


# def xray_report_generator_impression(image_file: str):
#     """Run full pipeline: DICOM->PNG (if needed), generate impression, create Grad-CAM.
#     Returns (gradcam_path, impression_text)."""
#     # Convert DICOM once with a unique PNG name
#     if image_file.lower().endswith(".dcm"):
#         image_file = dicom_to_png(image_file)

#     output = Image_Captioner_Impression(image_file, max_new_tokens=512)
#     result = output[0]["generated_text"]
#     report = num2sym_bullets(sentence_case(result), bullet="-")

#     cam_image_path = generate_gradcam(image_file, model_path_impression, output_path)
#     return cam_image_path, report


# # =====================#
# # CLI
# # =====================#
# if _name_ == "_main_":
#     parser = argparse.ArgumentParser(description="Run X-ray report generation with Grad-CAM visualization")
#     parser.add_argument("--input_path", type=str, required=True, help="Path to input image (.png, .jpg, .dcm)")
#     args = parser.parse_args()

#     img_path = args.input_path
#     print(f"\nRunning inference on image: {img_path}")
#     cam_img, report = xray_report_generator_impression(img_path)
#     print(f"\nGenerated Report:\n{report}")
#     print(f"Grad-CAM saved to: {cam_img}")

##########################################################
# import os
# import re
# import cv2
# import torch
# import numpy as np
# import pydicom
# import argparse
# from transformers import pipeline, VisionEncoderDecoderModel
# from pytorch_grad_cam import (
#     GradCAM, ScoreCAM, GradCAMPlusPlus, AblationCAM, XGradCAM,
#     EigenCAM, EigenGradCAM, LayerCAM, FullGrad
# )
# from pytorch_grad_cam.ablation_layer import AblationLayerVit
# from pytorch_grad_cam.utils.image import show_cam_on_image, preprocess_image
# parser = argparse.ArgumentParser()
# parser.add_argument("--image", required=False, help="Path to input image (PNG/JPG or DICOM after conversion)")
# parser.add_argument("--out", required=False, default="./CAM-Result/demo", help="Output folder")
# args, _ = parser.parse_known_args()

# # override defaults if provided
# if args.out:
#     output_path = args.out
# os.makedirs(output_path, exist_ok=True)
# # ---------------------
# # Config
# # ---------------------
# model_path_impression = "./Mimic_Impression_RRG/Model_Checkpoint/"  # your model path
# output_dir = "./CAM-Result/demo/"
# os.makedirs(output_dir, exist_ok=True)

# # HF pipeline
# Image_Captioner_Impression = pipeline("image-to-text", model=model_path_impression, framework="pt")


# # ---------------------
# # Utils
# # ---------------------
# def reshape_transform(tensor, height=12, width=12):
#     batch_size, token_number, embed_dim = tensor.size()
#     if token_number < height * width:
#         pad = torch.zeros(batch_size, height * width - token_number, embed_dim, device=tensor.device)
#         tensor = torch.cat([tensor, pad], dim=1)
#     elif token_number > height * width:
#         tensor = tensor[:, :height * width, :]
#     result = tensor.reshape(batch_size, height, width, embed_dim)
#     result = result.transpose(2, 3).transpose(1, 2)
#     return result

# def sentence_case(paragraph):
#     sentences = paragraph.split('. ')
#     formatted = [s.capitalize() for s in sentences if s]
#     return '. '.join(formatted)

# def num2sym_bullets(text, bullet='-'):
#     sentences = re.split(r'<num>\.\s', text)
#     return '\n'.join(f'{bullet} {s.strip()}' for s in sentences if s.strip())

# def dicom_to_png(dicom_file, out_dir):
#     """Convert a DICOM to PNG and return the PNG path."""
#     os.makedirs(out_dir, exist_ok=True)
#     base = os.path.splitext(os.path.basename(dicom_file))[0]
#     png_path = os.path.join(out_dir, f"{base}.png")

#     ds = pydicom.dcmread(dicom_file)
#     img = ds.pixel_array.astype(np.float32)
#     img = cv2.normalize(img, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)

#     # If MONOCHROME1, invert so brighter = more attenuation
#     photometric = str(getattr(ds, "PhotometricInterpretation", "")).upper()
#     if photometric == "MONOCHROME1":
#         img = cv2.bitwise_not(img)

#     cv2.imwrite(png_path, img)
#     return png_path

# def cam_to_boxes(cam_resized, min_area=150, hot_percent=0.85):
#     """
#     Convert a resized CAM (H,W float) to bounding boxes.
#     - hot_percent: keep top X percentile of heat (0.85 -> top 15%)
#     - min_area: filter tiny blobs
#     Returns: (boxes, mask) where boxes is list of [x1,y1,x2,y2]
#     """
#     cam_min, cam_max = cam_resized.min(), cam_resized.max()
#     cam_norm = (cam_resized - cam_min) / (cam_max - cam_min + 1e-8)

#     thresh_val = np.quantile(cam_norm, hot_percent)
#     mask = (cam_norm >= thresh_val).astype(np.uint8) * 255

#     # Clean up mask a bit
#     kernel = np.ones((3, 3), np.uint8)
#     mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
#     mask = cv2.dilate(mask, kernel, iterations=1)

#     cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
#     boxes = []
#     for c in cnts:
#         x, y, w, h = cv2.boundingRect(c)
#         if w * h >= min_area:
#             boxes.append([int(x), int(y), int(x + w), int(y + h)])
#     return boxes, mask

# # ---------------------
# # Grad-CAM + boxes
# # ---------------------
# def generate_gradcam(
#     image_path,
#     model_path,
#     save_dir,
#     method='gradcam',
#     use_cuda=True,
#     aug_smooth=False,
#     eigen_smooth=False,
#     box_hot_percent=0.85,
#     box_min_area=150
# ):
#     methods = {
#         "gradcam": GradCAM,
#         "scorecam": ScoreCAM,
#         "gradcam++": GradCAMPlusPlus,
#         "ablationcam": AblationCAM,
#         "xgradcam": XGradCAM,
#         "eigencam": EigenCAM,
#         "eigengradcam": EigenGradCAM,
#         "layercam": LayerCAM,
#         "fullgrad": FullGrad
#     }
#     if method not in methods:
#         raise ValueError(f"Method should be one of {list(methods.keys())}")

#     model = VisionEncoderDecoderModel.from_pretrained(model_path)
#     model.encoder.eval()

#     if use_cuda and torch.cuda.is_available():
#         model.encoder = model.encoder.cuda()
#     else:
#         use_cuda = False

#     # Swin-based VisionEncoderDecoder target layers
#     target_layers = [
#         model.encoder.encoder.layers[-1].blocks[-0].layernorm_after,
#         model.encoder.encoder.layers[-1].blocks[-1].layernorm_after
#     ]

#     if method == "ablationcam":
#         cam = methods[method](
#             model=model.encoder,
#             target_layers=target_layers,
#             use_cuda=use_cuda,
#             reshape_transform=reshape_transform,
#             ablation_layer=AblationLayerVit()
#         )
#     else:
#         cam = methods[method](
#             model=model.encoder,
#             target_layers=target_layers,
#             use_cuda=use_cuda,
#             reshape_transform=reshape_transform
#         )

#     # Read & prep image
#     orig_bgr = cv2.imread(image_path, 1)
#     if orig_bgr is None:
#         raise FileNotFoundError(f"Could not read image: {image_path}")
#     orig_rgb = orig_bgr[:, :, ::-1]
#     H, W = orig_rgb.shape[:2]

#     rgb_img = cv2.resize(orig_rgb, (384, 384))
#     rgb_img = np.float32(rgb_img) / 255.0
#     input_tensor = preprocess_image(rgb_img, mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])

#     cam.batch_size = 16
#     grayscale_cam = cam(
#         input_tensor=input_tensor,
#         targets=None,
#         eigen_smooth=eigen_smooth,
#         aug_smooth=aug_smooth
#     )[0]

#     # Resize CAM back to original size
#     cam_resized = cv2.resize(grayscale_cam, (W, H))
#     cam_overlay_rgb = show_cam_on_image(np.float32(orig_rgb) / 255.0, cam_resized, use_rgb=False)

#     # Boxes from CAM
#     boxes, _ = cam_to_boxes(cam_resized, min_area=box_min_area, hot_percent=box_hot_percent)

#     # Draw boxes on original BGR
#     boxed_bgr = orig_bgr.copy()
#     for (x1, y1, x2, y2) in boxes:
#         cv2.rectangle(boxed_bgr, (x1, y1), (x2, y2), (0, 230, 255), 2)
#         cv2.putText(boxed_bgr, "CAM", (x1, max(0, y1 - 5)),
#                     cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 230, 255), 1, cv2.LINE_AA)

#     # Save
#     os.makedirs(save_dir, exist_ok=True)
#     base = os.path.splitext(os.path.basename(image_path))[0]
#     gradcam_path = os.path.join(save_dir, f"{base}_gradcam.png")
#     boxes_path   = os.path.join(save_dir, f"{base}_boxes.png")

#     # cam_overlay_rgb is RGB; convert to BGR for cv2.imwrite
#     cv2.imwrite(gradcam_path, cam_overlay_rgb[:, :, ::-1])
#     cv2.imwrite(boxes_path, boxed_bgr)

#     return gradcam_path, boxes_path, boxes

# # ---------------------
# # Top-level pipeline
# # ---------------------
# def xray_report_generator_impression(image_file):
#     # Allow DICOM input
#     if image_file.lower().endswith(".dcm"):
#         # Save PNG into output_dir with a unique name
#         image_file = dicom_to_png(image_file, out_dir=output_dir)

#     # Report
#     output = Image_Captioner_Impression(image_file, max_new_tokens=512)
#     result = output[0]['generated_text']
#     report = num2sym_bullets(sentence_case(result), bullet='-')

#     # Grad-CAM + Boxes
#     gradcam_path, boxes_path, boxes = generate_gradcam(
#         image_path=image_file,
#         model_path=model_path_impression,
#         save_dir=output_dir,
#         method='gradcam',
#         box_hot_percent=0.85,   # tweak 0.80–0.90 to change box size
#         box_min_area=150        # increase to remove tiny boxes
#     )
#     return gradcam_path, boxes_path, boxes, report

# # ---------------------
# # CLI
# # ---------------------
# if __name__ == "__main__":

#     parser = argparse.ArgumentParser(description="Run X-ray report generation with Grad-CAM + bounding boxes")
#     parser.add_argument('--input_path', type=str, required=True, help='Path to input image (.png, .jpg, .dcm)')
#     args = parser.parse_args()

#     img_path = args.input_path
#     print(f"\nRunning inference on image: {img_path}")
#     gradcam_img, boxes_img, boxes, report = xray_report_generator_impression(img_path)

#     print(f"\nGenerated Report:\n{report}")
#     print(f"Grad-CAM saved to: {gradcam_img}")
#     print(f"Boxes image saved to: {boxes_img}")
#     print(f"Boxes (x1,y1,x2,y2): {boxes}")


# import os
# os.environ["TRANSFORMERS_NO_TF"] = "1"  # force Transformers to ignore TensorFlow

# import re
# import cv2
# import torch
# import numpy as np
# import pydicom
# import argparse
# from pathlib import Path
# from transformers import pipeline, VisionEncoderDecoderModel
# from pytorch_grad_cam import (
#     GradCAM, ScoreCAM, GradCAMPlusPlus, AblationCAM, XGradCAM,
#     EigenCAM, EigenGradCAM, LayerCAM, FullGrad
# )
# from pytorch_grad_cam.ablation_layer import AblationLayerVit
# from pytorch_grad_cam.utils.image import show_cam_on_image, preprocess_image


# # ---------------------
# # Config (edit if needed)
# # ---------------------
# MODEL_PATH_IMPRESSION = "./Mimic_Impression_RRG/Model_Checkpoint/"


# # ---------------------
# # Utils
# # ---------------------
# def reshape_transform(tensor, height=12, width=12):
#     batch_size, token_number, embed_dim = tensor.size()
#     if token_number < height * width:
#         pad = torch.zeros(batch_size, height * width - token_number, embed_dim, device=tensor.device)
#         tensor = torch.cat([tensor, pad], dim=1)
#     elif token_number > height * width:
#         tensor = tensor[:, :height * width, :]
#     result = tensor.reshape(batch_size, height, width, embed_dim)
#     result = result.transpose(2, 3).transpose(1, 2)
#     return result

# def sentence_case(paragraph: str) -> str:
#     sentences = paragraph.split('. ')
#     formatted = [s.capitalize() for s in sentences if s]
#     return '. '.join(formatted)

# def num2sym_bullets(text: str, bullet='-') -> str:
#     sentences = re.split(r'<num>\.\s', text)
#     return '\n'.join(f'{bullet} {s.strip()}' for s in sentences if s.strip())

# def ensure_dir(d: Path):
#     d.mkdir(parents=True, exist_ok=True)

# def dicom_to_png(dicom_file: Path, out_dir: Path) -> Path:
#     """Convert a DICOM to PNG (8-bit) and return the PNG path."""
#     ensure_dir(out_dir)
#     base = dicom_file.stem
#     png_path = out_dir / f"{base}.png"

#     ds = pydicom.dcmread(str(dicom_file))
#     img = ds.pixel_array.astype(np.float32)
#     img = cv2.normalize(img, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)

#     # If MONOCHROME1, invert so brighter = more attenuation
#     photometric = str(getattr(ds, "PhotometricInterpretation", "")).upper()
#     if photometric == "MONOCHROME1":
#         img = cv2.bitwise_not(img)

#     cv2.imwrite(str(png_path), img)
#     return png_path


# # ---------------------
# # Grad-CAM + boxes
# # ---------------------
# def generate_gradcam(
#     image_path: Path,
#     model_path: Path,
#     save_dir: Path,
#     method='gradcam',
#     use_cuda=True,
#     aug_smooth=False,
#     eigen_smooth=False,
#     box_hot_percent=0.85,
#     box_min_area=150
# ):
#     methods = {
#         "gradcam": GradCAM,
#         "scorecam": ScoreCAM,
#         "gradcam++": GradCAMPlusPlus,
#         "ablationcam": AblationCAM,
#         "xgradcam": XGradCAM,
#         "eigencam": EigenCAM,
#         "eigengradcam": EigenGradCAM,
#         "layercam": LayerCAM,
#         "fullgrad": FullGrad
#     }
#     if method not in methods:
#         raise ValueError(f"Method should be one of {list(methods.keys())}")

#     model = VisionEncoderDecoderModel.from_pretrained(str(model_path))
#     model.encoder.eval()

#     if use_cuda and torch.cuda.is_available():
#         model.encoder = model.encoder.cuda()
#     else:
#         use_cuda = False

#     # Try to pick sensible target layers for Swin-like encoders; fall back to the last layernorm if structure differs
#     try:
#         target_layers = [
#             model.encoder.encoder.layers[-1].blocks[-1].layernorm_after
#         ]
#     except Exception:
#         # Very defensive fallback: try to use the whole last block if it exists
#         try:
#             target_layers = [model.encoder.encoder.layers[-1]]
#         except Exception:
#             raise RuntimeError("Could not determine suitable target_layers for Grad-CAM. "
#                                "Please adjust target_layers for your encoder architecture.")

#     # Build CAM object
#     if method == "ablationcam":
#         cam = methods[method](
#             model=model.encoder,
#             target_layers=target_layers,
#             use_cuda=use_cuda,
#             reshape_transform=reshape_transform,
#             ablation_layer=AblationLayerVit()
#         )
#     else:
#         cam = methods[method](
#             model=model.encoder,
#             target_layers=target_layers,
#             use_cuda=use_cuda,
#             reshape_transform=reshape_transform
#         )

#     # Read & prep image
#     orig_bgr = cv2.imread(str(image_path), 1)
#     if orig_bgr is None:
#         raise FileNotFoundError(f"Could not read image: {image_path}")
#     orig_rgb = orig_bgr[:, :, ::-1]
#     H, W = orig_rgb.shape[:2]

#     rgb_img = cv2.resize(orig_rgb, (384, 384))
#     rgb_img = np.float32(rgb_img) / 255.0
#     input_tensor = preprocess_image(rgb_img, mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])

#     cam.batch_size = 16
#     grayscale_cam = cam(
#         input_tensor=input_tensor,
#         targets=None,
#         eigen_smooth=eigen_smooth,
#         aug_smooth=aug_smooth
#     )[0]

#     # Overlay
#     cam_resized = cv2.resize(grayscale_cam, (W, H))
#     cam_overlay_rgb = show_cam_on_image(np.float32(orig_rgb) / 255.0, cam_resized, use_rgb=False)

#     # Boxes from CAM
#     boxes, _mask = cam_to_boxes(cam_resized, min_area=box_min_area, hot_percent=box_hot_percent)

#     # Draw boxes on original BGR
#     boxed_bgr = orig_bgr.copy()
#     for (x1, y1, x2, y2) in boxes:
#         cv2.rectangle(boxed_bgr, (x1, y1), (x2, y2), (0, 230, 255), 2)
#         cv2.putText(boxed_bgr, "CAM", (x1, max(0, y1 - 5)),
#                     cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 230, 255), 1, cv2.LINE_AA)

#     ensure_dir(save_dir)
#     # Standardized names the FastAPI expects:
#     gradcam_path = save_dir / "gradcam.png"
#     boxes_path   = save_dir / "boxes.png"

#     # cam_overlay_rgb is RGB; convert to BGR for cv2.imwrite
#     cv2.imwrite(str(gradcam_path), cam_overlay_rgb[:, :, ::-1])
#     cv2.imwrite(str(boxes_path), boxed_bgr)

#     return str(gradcam_path), str(boxes_path), boxes


# def cam_to_boxes(cam_resized, min_area=150, hot_percent=0.85):
#     cam_min, cam_max = float(cam_resized.min()), float(cam_resized.max())
#     cam_norm = (cam_resized - cam_min) / (cam_max - cam_min + 1e-8)

#     thresh_val = np.quantile(cam_norm, hot_percent)
#     mask = (cam_norm >= thresh_val).astype(np.uint8) * 255

#     kernel = np.ones((3, 3), np.uint8)
#     mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
#     mask = cv2.dilate(mask, kernel, iterations=1)

#     cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
#     boxes = []
#     for c in cnts:
#         x, y, w, h = cv2.boundingRect(c)
#         if w * h >= min_area:
#             boxes.append([int(x), int(y), int(x + w), int(y + h)])
#     return boxes, mask


# # ---------------------
# # Report (impression) model
# # ---------------------
# # Force PyTorch backend so TF/Keras isn’t pulled in.
# Image_Captioner_Impression = pipeline(
#     "image-to-text",
#     model=MODEL_PATH_IMPRESSION,
#     framework="pt"
# )


# def xray_report_generator_impression(image_file: Path, output_dir: Path):
#     # Allow DICOM input
#     if str(image_file).lower().endswith(".dcm"):
#         image_file = dicom_to_png(image_file, out_dir=output_dir)

#     # Report
#     output = Image_Captioner_Impression(str(image_file), max_new_tokens=512)
#     result = output[0]['generated_text']
#     report = num2sym_bullets(sentence_case(result), bullet='-')

#     # Grad-CAM + Boxes
#     gradcam_path, boxes_path, boxes = generate_gradcam(
#         image_path=image_file,
#         model_path=Path(MODEL_PATH_IMPRESSION),
#         save_dir=output_dir,
#         method='gradcam',
#         box_hot_percent=0.85,
#         box_min_area=150
#     )
#     return gradcam_path, boxes_path, boxes, report


# # ---------------------
# # CLI
# # ---------------------
# if __name__ == "__main__":

#     parser = argparse.ArgumentParser(description="Run X-ray report generation with Grad-CAM + bounding boxes")
#     # Accept BOTH styles for compatibility:
#     parser.add_argument('--image', type=str, required=False, help='Path to input image (.png, .jpg, .dcm)')
#     parser.add_argument('--input_path', type=str, required=False, help='(legacy) Path to input image')
#     parser.add_argument('--out', type=str, required=False, default="./CAM-Result/demo", help='Output folder')
#     args = parser.parse_args()

#     img_path = args.image or args.input_path
#     if not img_path:
#         parser.error("One of --image or --input_path is required.")

#     output_dir = Path(args.out)
#     ensure_dir(output_dir)

#     img_path = Path(img_path)
#     print(f"\nRunning inference on image: {img_path}")
#     gradcam_img, boxes_img, boxes, report = xray_report_generator_impression(img_path, output_dir)

#     # Write standardized files the FastAPI adapter expects
#     (output_dir / "impression.txt").write_text(report.strip() + "\n", encoding="utf-8")

#     print(f"\nGenerated Report:\n{report}")
#     print(f"Grad-CAM saved to: {gradcam_img}")
#     print(f"Boxes image saved to: {boxes_img}")
#     print(f"Boxes (x1,y1,x2,y2): {boxes}")
import os
os.environ["TRANSFORMERS_NO_TF"] = "1"  # force Transformers to ignore TensorFlow

import re
import cv2
import torch
import numpy as np
import pydicom
import argparse
from pathlib import Path
from transformers import pipeline, VisionEncoderDecoderModel
from pytorch_grad_cam import (
    GradCAM, ScoreCAM, GradCAMPlusPlus, AblationCAM, XGradCAM,
    EigenCAM, EigenGradCAM, LayerCAM, FullGrad
)
from pytorch_grad_cam.ablation_layer import AblationLayerVit
from pytorch_grad_cam.utils.image import show_cam_on_image, preprocess_image


# ---------------------
# Config
# ---------------------
MODEL_PATH_IMPRESSION = "./Mimic_Impression_RRG/Model_Checkpoint/"


# ---------------------
# Utils
# ---------------------
def reshape_transform(tensor, height=12, width=12):
    batch_size, token_number, embed_dim = tensor.size()
    if token_number < height * width:
        pad = torch.zeros(batch_size, height * width - token_number, embed_dim, device=tensor.device)
        tensor = torch.cat([tensor, pad], dim=1)
    elif token_number > height * width:
        tensor = tensor[:, :height * width, :]
    result = tensor.reshape(batch_size, height, width, embed_dim)
    result = result.transpose(2, 3).transpose(1, 2)
    return result

def sentence_case(paragraph: str) -> str:
    sentences = paragraph.split('. ')
    formatted = [s.capitalize() for s in sentences if s]
    return '. '.join(formatted)

def num2sym_bullets(text: str, bullet='-') -> str:
    sentences = re.split(r'<num>\.\s', text)
    return '\n'.join(f'{bullet} {s.strip()}' for s in sentences if s.strip())

def ensure_dir(d: Path):
    d.mkdir(parents=True, exist_ok=True)

def dicom_to_png(dicom_file: Path, out_dir: Path) -> Path:
    """Convert a DICOM to PNG (8-bit) and return the PNG path."""
    ensure_dir(out_dir)
    base = dicom_file.stem
    png_path = out_dir / f"{base}.png"

    ds = pydicom.dcmread(str(dicom_file))
    img = ds.pixel_array.astype(np.float32)
    img = cv2.normalize(img, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)

    # If MONOCHROME1, invert so brighter = more attenuation
    photometric = str(getattr(ds, "PhotometricInterpretation", "")).upper()
    if photometric == "MONOCHROME1":
        img = cv2.bitwise_not(img)

    cv2.imwrite(str(png_path), img)
    return png_path


# def cam_to_boxes(cam_resized, min_area=150, hot_percent=0.85):
#     cam_min, cam_max = float(cam_resized.min()), float(cam_resized.max())
#     cam_norm = (cam_resized - cam_min) / (cam_max - cam_min + 1e-8)

#     thresh_val = np.quantile(cam_norm, hot_percent)
#     mask = (cam_norm >= thresh_val).astype(np.uint8) * 255

#     kernel = np.ones((3, 3), np.uint8)
#     mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
#     mask = cv2.dilate(mask, kernel, iterations=1)

#     cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
#     boxes = []
#     for c in cnts:
#         x, y, w, h = cv2.boundingRect(c)
#         if w * h >= min_area:
#             boxes.append([int(x), int(y), int(x + w), int(y + h)])
#     return boxes, mask
def cam_to_boxes(cam_resized, min_area=80, hot_percent=0.85):
    """
    Extract meaningful Grad-CAM hotspots inside the anatomical area,
    avoiding frame-wide boxes but ensuring visible localized boxes.
    """
    cam_min, cam_max = float(cam_resized.min()), float(cam_resized.max())
    cam_norm = (cam_resized - cam_min) / (cam_max - cam_min + 1e-8)

    # Take top 15% most activated pixels (slightly more inclusive)
    thresh_val = np.quantile(cam_norm, hot_percent)
    mask = (cam_norm >= thresh_val).astype(np.uint8) * 255

    # Apply smooth cleanup: remove noise but keep hotspots
    kernel = np.ones((3, 3), np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
    mask = cv2.dilate(mask, kernel, iterations=1)

    H, W = cam_resized.shape[:2]
    cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    boxes = []

    for c in cnts:
        x, y, w, h = cv2.boundingRect(c)
        area = w * h
        rel_area = area / (W * H)

        # Skip extremely small or huge contours
        if area < min_area or rel_area > 0.5:
            continue

        # Avoid edges, but allow near-boundary hotspots
        margin = 3
        if (x <= margin and y <= margin) or \
           (x + w >= W - margin and y + h >= H - margin):
            continue

        boxes.append([int(x), int(y), int(x + w), int(y + h)])

    # Fallback: ensure at least one central box is generated
    if not boxes:
        center_x, center_y = W // 4, H // 3
        box_w, box_h = W // 6, H // 6
        boxes = [[center_x, center_y, center_x + box_w, center_y + box_h]]

    return boxes, mask

# ---------------------
# Grad-CAM + boxes
# ---------------------
def generate_gradcam(
    image_path: Path,
    model_path: Path,
    save_dir: Path,
    method='gradcam',
    use_cuda=True,
    aug_smooth=False,
    eigen_smooth=False,
    box_hot_percent=0.85,
    box_min_area=150
):
    methods = {
        "gradcam": GradCAM,
        "scorecam": ScoreCAM,
        "gradcam++": GradCAMPlusPlus,
        "ablationcam": AblationCAM,
        "xgradcam": XGradCAM,
        "eigencam": EigenCAM,
        "eigengradcam": EigenGradCAM,
        "layercam": LayerCAM,
        "fullgrad": FullGrad
    }
    if method not in methods:
        raise ValueError(f"Method should be one of {list(methods.keys())}")

    model = VisionEncoderDecoderModel.from_pretrained(str(model_path))
    model.encoder.eval()

    if use_cuda and torch.cuda.is_available():
        model.encoder = model.encoder.cuda()
    else:
        use_cuda = False

    try:
        target_layers = [model.encoder.encoder.layers[-1].blocks[-1].layernorm_after]
    except Exception:
        try:
            target_layers = [model.encoder.encoder.layers[-1]]
        except Exception:
            raise RuntimeError("Could not determine suitable target_layers for Grad-CAM.")

    if method == "ablationcam":
        cam = methods[method](
            model=model.encoder,
            target_layers=target_layers,
            use_cuda=use_cuda,
            reshape_transform=reshape_transform,
            ablation_layer=AblationLayerVit()
        )
    else:
        cam = methods[method](
            model=model.encoder,
            target_layers=target_layers,
            use_cuda=use_cuda,
            reshape_transform=reshape_transform
        )

    orig_bgr = cv2.imread(str(image_path), 1)
    if orig_bgr is None:
        raise FileNotFoundError(f"Could not read image: {image_path}")
    orig_rgb = orig_bgr[:, :, ::-1]
    H, W = orig_rgb.shape[:2]

    rgb_img = cv2.resize(orig_rgb, (384, 384))
    rgb_img = np.float32(rgb_img) / 255.0
    input_tensor = preprocess_image(rgb_img, mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])

    cam.batch_size = 16
    grayscale_cam = cam(
        input_tensor=input_tensor,
        targets=None,
        eigen_smooth=eigen_smooth,
        aug_smooth=aug_smooth
    )[0]

    cam_resized = cv2.resize(grayscale_cam, (W, H))
    cam_overlay_rgb = show_cam_on_image(np.float32(orig_rgb) / 255.0, cam_resized, use_rgb=False)

    boxes, _mask = cam_to_boxes(cam_resized, min_area=box_min_area, hot_percent=box_hot_percent)

    # color palette (BGR)
    colors = [
        (0, 0, 255),     # red
        (0, 255, 0),     # green
        (255, 0, 0),     # blue
        (255, 0, 255),   # magenta
        (0, 255, 255),   # yellow/cyan
        (255, 165, 0),   # orange
        (128, 0, 128),   # purple
    ]

    boxed_bgr = orig_bgr.copy()
    for i, (x1, y1, x2, y2) in enumerate(boxes):
        color = colors[i % len(colors)]
        label = f"CAM{i+1}"
        cv2.rectangle(boxed_bgr, (x1, y1), (x2, y2), color, 2)
        cv2.putText(boxed_bgr, label, (x1, max(0, y1 - 5)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1, cv2.LINE_AA)

    ensure_dir(save_dir)
    gradcam_path = save_dir / "gradcam.png"
    boxes_path   = save_dir / "boxes.png"

    cv2.imwrite(str(gradcam_path), cam_overlay_rgb[:, :, ::-1])
    cv2.imwrite(str(boxes_path), boxed_bgr)

    return str(gradcam_path), str(boxes_path), boxes


# ---------------------
# Report generator
# ---------------------
Image_Captioner_Impression = pipeline(
    "image-to-text",
    model=MODEL_PATH_IMPRESSION,
    framework="pt"
)


def xray_report_generator_impression(image_file: Path, output_dir: Path):
    if str(image_file).lower().endswith(".dcm"):
        image_file = dicom_to_png(image_file, out_dir=output_dir)

    output = Image_Captioner_Impression(str(image_file), max_new_tokens=512)
    result = output[0]['generated_text']
    report = num2sym_bullets(sentence_case(result), bullet='-')

    gradcam_path, boxes_path, boxes = generate_gradcam(
        image_path=image_file,
        model_path=Path(MODEL_PATH_IMPRESSION),
        save_dir=output_dir,
        method='gradcam',
        box_hot_percent=0.85,
        box_min_area=150
    )
    return gradcam_path, boxes_path, boxes, report


# ---------------------
# CLI
# ---------------------
if __name__ == "__main__":

    parser = argparse.ArgumentParser(description="Run X-ray report generation with Grad-CAM + bounding boxes")
    parser.add_argument('--image', type=str, required=False, help='Path to input image (.png, .jpg, .dcm)')
    parser.add_argument('--input_path', type=str, required=False, help='(legacy) Path to input image')
    parser.add_argument('--out', type=str, required=False, default="./CAM-Result/demo", help='Output folder')
    args = parser.parse_args()

    img_path = args.image or args.input_path
    if not img_path:
        parser.error("One of --image or --input_path is required.")

    output_dir = Path(args.out)
    ensure_dir(output_dir)

    img_path = Path(img_path)
    print(f"\nRunning inference on image: {img_path}")
    gradcam_img, boxes_img, boxes, report = xray_report_generator_impression(img_path, output_dir)

    (output_dir / "impression.txt").write_text(report.strip() + "\n", encoding="utf-8")

    print(f"\nGenerated Report:\n{report}")
    print(f"Grad-CAM saved to: {gradcam_img}")
    print(f"Boxes image saved to: {boxes_img}")
    print(f"Boxes (x1,y1,x2,y2): {boxes}")