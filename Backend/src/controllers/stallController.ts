import type { Request, Response } from 'express';
import { StallService } from '../services/stallService.ts';
import type { ListStallsQuery } from '../schemas/stall.schema.ts';
import { getRequestMeta } from '../utils/requestMeta.ts';

export class StallController {
  private stallService: StallService;

  constructor(stallService: StallService = new StallService()) {
    this.stallService = stallService;
  }

  getStalls = async (req: Request, res: Response): Promise<Response> => {
    // Sudah divalidasi dan di-default oleh middleware validate (page = 1, limit = 10)
    const { search, category, page, limit } = req.query as unknown as ListStallsQuery;

    const { data, total } = await this.stallService.getAllStalls({
      search,
      category,
      page,
      limit,
    });

    return res.status(200).json({ status: 'success', meta: { page, limit, total }, data });
  };

  getStallById = async (req: Request, res: Response): Promise<Response> => {
    const stall = await this.stallService.getStallById(Number(req.params.id));
    return res.status(200).json({ status: 'success', data: stall });
  };

  getStallMenus = async (req: Request, res: Response): Promise<Response> => {
    const menus = await this.stallService.getStallMenus(Number(req.params.id));
    return res.status(200).json({ status: 'success', data: menus });
  };

  getStallReviews = async (req: Request, res: Response): Promise<Response> => {
    const reviews = await this.stallService.getStallReviews(Number(req.params.id));
    return res.status(200).json({ status: 'success', data: reviews });
  };

  // ownerId selalu dari token, bukan dari request body.
  createStall = async (req: Request, res: Response): Promise<Response> => {
    const stall = await this.stallService.createStall(
      { ...req.body, ownerId: req.user!.id },
      req.user!,
      getRequestMeta(req),
    );
    return res.status(201).json({ status: 'success', data: stall });
  };

  // Pengecekan "owner hanya warung miliknya" dilakukan di service.
  updateStall = async (req: Request, res: Response): Promise<Response> => {
    const stall = await this.stallService.updateStall(
      Number(req.params.id),
      req.body,
      req.user!,
      getRequestMeta(req),
    );
    return res.status(200).json({ status: 'success', data: stall });
  };

  deleteStall = async (req: Request, res: Response): Promise<Response> => {
    const stall = await this.stallService.deleteStall(
      Number(req.params.id),
      req.user!,
      getRequestMeta(req),
    );
    return res.status(200).json({ status: 'success', data: stall });
  };

  // userId penulis review selalu dari token.
  createReview = async (req: Request, res: Response): Promise<Response> => {
    const review = await this.stallService.createReview(
      Number(req.params.id),
      req.user!,
      req.body,
      getRequestMeta(req),
    );
    return res.status(201).json({ status: 'success', data: review });
  };
}