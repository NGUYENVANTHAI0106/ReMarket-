import { supabase } from '@/core/config/supabase';
import { PurchaseRequest } from '@/domain/request/entities/PurchaseRequest';
import { SellerRevenue } from '@/domain/request/entities/SellerRevenue';
import { PurchaseRequestRepository } from '@/domain/request/repositories/PurchaseRequestRepository';

export class SupabasePurchaseRequestRepository implements PurchaseRequestRepository {
  async create(listingId: string): Promise<PurchaseRequest> {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('seller_id,status')
      .eq('id', listingId)
      .single();
    if (listingError) throw listingError;
    if (listing.status !== 'published') throw new Error('CONFLICT');
    if (listing.seller_id === userData.user.id) throw new Error('FORBIDDEN');

    const { data, error } = await supabase
      .from('purchase_requests')
      .insert({
        listing_id: listingId,
        buyer_id: userData.user.id,
        seller_id: listing.seller_id,
        status: 'pending',
      })
      .select('*')
      .single();
    if (error) throw error;
    return this.map(data);
  }

  async listForBuyer(): Promise<PurchaseRequest[]> {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    return this.listBy('buyer_id', userData.user.id);
  }

  async listForSeller(): Promise<PurchaseRequest[]> {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('UNAUTHENTICATED');
    return this.listBy('seller_id', userData.user.id);
  }

  async accept(requestId: string): Promise<PurchaseRequest> {
    const { data, error } = await supabase.rpc('accept_purchase_request', { request_id: requestId });
    if (error) throw error;
    return this.map(data);
  }

  async reject(requestId: string): Promise<PurchaseRequest> {
    const { data, error } = await supabase
      .from('purchase_requests')
      .update({ status: 'rejected', updated_at: new Date().toISOString() })
      .eq('id', requestId)
      .select('*')
      .single();
    if (error) throw error;
    return this.map(data);
  }

  async complete(requestId: string): Promise<PurchaseRequest> {
    const { data, error } = await supabase
      .from('purchase_requests')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', requestId)
      .select('*')
      .single();
    if (error) throw error;
    return this.map(data);
  }

  async getSellerRevenue(): Promise<SellerRevenue> {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('UNAUTHENTICATED');

    const { data, error } = await supabase.rpc('get_seller_revenue');
    if (error?.code === 'PGRST202') throw new Error('Máy chủ chưa cập nhật chức năng doanh thu.');
    if (error) throw error;
    const summary = Array.isArray(data) ? data[0] : data;
    if (!summary) throw new Error('REVENUE_RESPONSE_INVALID');
    return {
      totalRevenue: Number(summary.total_revenue),
      soldCount: Number(summary.sold_count),
    };
  }

  async cancel(requestId: string): Promise<PurchaseRequest> {
    const { data, error } = await supabase
      .from('purchase_requests')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', requestId)
      .select('*')
      .single();
    if (error) throw error;
    return this.map(data);
  }

  private async listBy(column: 'buyer_id' | 'seller_id', userId: string): Promise<PurchaseRequest[]> {
    const { data, error } = await supabase
      .from('purchase_requests')
      .select('*')
      .eq(column, userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => this.map(row));
  }

  private map(row: {
    id: string; listing_id: string; buyer_id: string; seller_id: string;
    status: PurchaseRequest['status']; created_at: string; updated_at: string;
  }): PurchaseRequest {
    return {
      id: row.id,
      listingId: row.listing_id,
      buyerId: row.buyer_id,
      sellerId: row.seller_id,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
