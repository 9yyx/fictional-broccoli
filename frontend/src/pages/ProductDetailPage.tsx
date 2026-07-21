import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { addToCart, getProduct, getSKUs } from '../api';
import type { Product, SKU } from '../types';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [skus, setSkus] = useState<SKU[]>([]);
  const [selectedSkuId, setSelectedSkuId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (id) loadData(Number(id));
  }, [id]);

  async function loadData(productId: number) {
    try {
      setLoading(true);
      setError('');
      const [productData, skuData] = await Promise.all([
        getProduct(productId),
        getSKUs(productId),
      ]);
      setProduct(productData);
      const activeSkus = skuData.filter((sku) => sku.is_active);
      setSkus(activeSkus);
      setSelectedSkuId(activeSkus[0]?.id ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddToCart() {
    if (!selectedSkuId) {
      setStatusMessage('请选择商品规格');
      return;
    }
    try {
      await addToCart(selectedSkuId, quantity);
      setStatusMessage(`已将 ${quantity} 件商品加入购物车 ✅`);
      setTimeout(() => setStatusMessage(''), 2000);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const selectedSku = skus.find((s) => s.id === selectedSkuId);

  if (loading) {
    return (
      <div className="page-container">
        <div className="card loading-state">⏳ 加载中...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="message error">{error}</div>
        <button className="nav-btn" onClick={() => navigate(-1)}>← 返回</button>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page-container">
        <div className="card empty-state">商品不存在或已下架</div>
        <button className="nav-btn" onClick={() => navigate('/')}>← 返回商城</button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <button className="back-btn" onClick={() => navigate(-1)}>← 返回</button>

      {statusMessage && <div className="message">{statusMessage}</div>}

      <div className="product-detail-full">
        {/* Main info */}
        <section className="card product-main-info">
          <div className="card-header">
            <h2>{product.name}</h2>
            <span className={`stock-badge ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
              {product.stock > 0 ? '有货' : '缺货'}
            </span>
          </div>
          <p className="product-desc">{product.description || '暂无商品描述'}</p>
          <div className="product-info-grid">
            <div className="info-item">
              <span className="info-label">价格</span>
              <span className="price">¥{product.price}</span>
            </div>
            <div className="info-item">
              <span className="info-label">库存</span>
              <span>{product.stock} 件</span>
            </div>
            <div className="info-item">
              <span className="info-label">分类</span>
              <span>{product.category?.name}</span>
            </div>
          </div>
          {product.tags && product.tags.length > 0 && (
            <div className="tag-row">
              {product.tags.map((tag) => (
                <span key={tag.id} className="chip" style={tag.color ? { background: tag.color, color: '#fff' } : {}}>
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* SKU selection */}
        <section className="card sku-section-full">
          <h3>规格选择</h3>
          <div className="sku-grid">
            {skus.map((sku) => (
              <button
                key={sku.id}
                className={`sku-card ${selectedSkuId === sku.id ? 'active' : ''} ${sku.stock <= 0 ? 'disabled' : ''}`}
                onClick={() => sku.stock > 0 && setSelectedSkuId(sku.id)}
                disabled={sku.stock <= 0}
              >
                <div className="sku-name">{sku.name}</div>
                <div className="sku-price">¥{sku.price}</div>
                <div className="sku-stock">库存 {sku.stock}</div>
                {sku.attribute_values && sku.attribute_values.length > 0 && (
                  <div className="sku-attrs">
                    {sku.attribute_values.map((av) => (
                      <span key={av.id} className="attr-tag">{av.value}</span>
                    ))}
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Purchase actions */}
        <section className="card purchase-section">
          <h3>购买数量</h3>
          <div className="quantity-control">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
            <span className="quantity-value">{quantity}</span>
            <button onClick={() => setQuantity(Math.min(selectedSku?.stock ?? 99, quantity + 1))}>+</button>
          </div>
          {selectedSku && (
            <div className="purchase-summary">
              <div className="summary-item">
                <span>已选规格</span>
                <strong>{selectedSku.name}</strong>
              </div>
              <div className="summary-item">
                <span>小计</span>
                <strong className="price">¥{(selectedSku.price * quantity).toFixed(2)}</strong>
              </div>
            </div>
          )}
          <div className="purchase-actions">
            <button className="primary-btn" onClick={handleAddToCart} disabled={!selectedSkuId}>
              🛒 加入购物车
            </button>
            <button className="secondary-btn" onClick={() => navigate('/cart')}>
              去购物车结算
            </button>
          </div>
        </section>

        {/* Product metadata */}
        <section className="card product-meta-section">
          <h3>商品信息</h3>
          <table className="meta-table">
            <tbody>
              <tr><td>商品ID</td><td>{product.id}</td></tr>
              <tr><td>创建时间</td><td>{new Date(product.created_at).toLocaleString('zh-CN')}</td></tr>
              <tr><td>更新时间</td><td>{new Date(product.updated_at).toLocaleString('zh-CN')}</td></tr>
              {product.tags && product.tags.length > 0 && (
                <tr><td>标签</td><td>{product.tags.map((t) => t.name).join('、')}</td></tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
