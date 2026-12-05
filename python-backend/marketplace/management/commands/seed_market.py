from decimal import Decimal
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from marketplace.models import Category, SupplierProfile, Product, Order, OrderItem, CalculatorSave


class Command(BaseCommand):
    help = 'Seed the construction marketplace database with categories, suppliers, products, and sample orders'

    def handle(self, *args, **options):
        self.stdout.write('Seeding marketplace data...')

        categories_data = [
            {'name': 'Cement & Concrete', 'slug': 'cement-concrete'},
            {'name': 'Bricks & Blocks', 'slug': 'bricks-blocks'},
            {'name': 'Lumber & Timber', 'slug': 'lumber-timber'},
            {'name': 'Roofing Materials', 'slug': 'roofing-materials'},
            {'name': 'Power Tools', 'slug': 'power-tools'},
            {'name': 'Insulation & Drywall', 'slug': 'insulation-drywall'},
            {'name': 'Plumbing & Heating', 'slug': 'plumbing-heating'},
            {'name': 'Paints & Finishes', 'slug': 'paints-finishes'},
        ]

        categories = {}
        for cat_data in categories_data:
            cat, _ = Category.objects.update_or_create(
                slug=cat_data['slug'],
                defaults={'name': cat_data['name']}
            )
            categories[cat.slug] = cat

        suppliers_data = [
            {
                'username': 'guest_user',
                'company_name': 'BuildMaster Supply Co.',
                'inn': '7701234567',
                'description': 'Leading distributor of heavy construction materials, cement, and aggregates.',
                'is_verified': True,
            },
            {
                'username': 'supplier_eurocement',
                'company_name': 'EuroCement Group',
                'inn': '7702345678',
                'description': 'Certified concrete, mortar mixes, and masonry blocks manufacturer.',
                'is_verified': True,
            },
            {
                'username': 'supplier_protool',
                'company_name': 'ProTool Industrial',
                'inn': '7703456789',
                'description': 'Professional-grade power tools, laser levels, and site equipment.',
                'is_verified': True,
            },
            {
                'username': 'supplier_nordictimber',
                'company_name': 'Nordic Timber & Wood',
                'inn': '7704567890',
                'description': 'Kiln-dried structural lumber, plywood, and OSB panels.',
                'is_verified': True,
            },
            {
                'username': 'supplier_apexroof',
                'company_name': 'Apex Roofing & Insulation',
                'inn': '7705678901',
                'description': 'Modern roofing systems, thermal insulation, and waterproofing.',
                'is_verified': True,
            },
        ]

        suppliers = {}
        for sup_data in suppliers_data:
            user, _ = User.objects.get_or_create(username=sup_data['username'])
            supplier, _ = SupplierProfile.objects.update_or_create(
                user=user,
                defaults={
                    'company_name': sup_data['company_name'],
                    'inn': sup_data['inn'],
                    'description': sup_data['description'],
                    'is_verified': sup_data['is_verified'],
                }
            )
            suppliers[sup_data['username']] = supplier

        products_data = [
            {
                'name': 'Portland Cement M500 (50kg Bag)',
                'slug': 'portland-cement-m500-50kg',
                'category': 'cement-concrete',
                'supplier': 'guest_user',
                'price': Decimal('14.50'),
                'stock_quantity': 450,
                'image_url': 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
                'description': 'High-strength Portland Cement CEM I 42.5N (M500) suitable for structural concrete, foundations, and load-bearing walls.',
            },
            {
                'name': 'Ready-Mix Concrete M300 (1 m³)',
                'slug': 'ready-mix-concrete-m300',
                'category': 'cement-concrete',
                'supplier': 'supplier_eurocement',
                'price': Decimal('95.00'),
                'stock_quantity': 120,
                'image_url': 'https://images.unsplash.com/photo-1541888946425-d09bb18086f6?auto=format&fit=crop&w=800&q=80',
                'description': 'Structural ready-mix concrete B22.5 (M300) with crushed granite aggregate for strip and slab foundations.',
            },
            {
                'name': 'Washed River Sand (1 Ton Bulk Bag)',
                'slug': 'washed-river-sand-1t',
                'category': 'cement-concrete',
                'supplier': 'guest_user',
                'price': Decimal('42.00'),
                'stock_quantity': 200,
                'image_url': 'https://images.unsplash.com/photo-1508450859948-4e04fabaa4ea?auto=format&fit=crop&w=800&q=80',
                'description': 'Clean washed river sand (fraction 1.5-2.0mm) free of clay impurities, ideal for concrete, mortar, and screed.',
            },
            {
                'name': 'Crushed Granite Gravel 5-20mm (1 Ton)',
                'slug': 'crushed-granite-gravel-1t',
                'category': 'cement-concrete',
                'supplier': 'supplier_eurocement',
                'price': Decimal('55.00'),
                'stock_quantity': 180,
                'image_url': 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?auto=format&fit=crop&w=800&q=80',
                'description': 'High-density crushed granite aggregate (5-20mm) for high-load concrete foundations and drainage layers.',
            },
            {
                'name': 'Red Clay Facing Brick (Pallet / 400 pcs)',
                'slug': 'red-clay-facing-brick-pallet',
                'category': 'bricks-blocks',
                'supplier': 'guest_user',
                'price': Decimal('280.00'),
                'stock_quantity': 65,
                'image_url': 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&w=800&q=80',
                'description': 'Frost-resistant ceramic facing bricks M175 with smooth matte finish for facade cladding and brickwork.',
            },
            {
                'name': 'Aerated Concrete Block D500 600x250x200mm',
                'slug': 'aerated-concrete-block-d500',
                'category': 'bricks-blocks',
                'supplier': 'supplier_eurocement',
                'price': Decimal('6.80'),
                'stock_quantity': 1500,
                'image_url': 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80',
                'description': 'Autoclaved aerated concrete (AAC) thermal block with precision geometry for exterior and partition walls.',
            },
            {
                'name': 'Kiln-Dried Structural Pine Timber 50x150x6000mm',
                'slug': 'kiln-dried-pine-timber-50x150',
                'category': 'lumber-timber',
                'supplier': 'supplier_nordictimber',
                'price': Decimal('18.90'),
                'stock_quantity': 600,
                'image_url': 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=80',
                'description': 'Planed, kiln-dried grade A structural softwood timber (12% moisture) for framing, joists, and roof rafters.',
            },
            {
                'name': 'Oriented Strand Board (OSB-3) 12mm 2500x1250mm',
                'slug': 'osb-3-board-12mm',
                'category': 'lumber-timber',
                'supplier': 'supplier_nordictimber',
                'price': Decimal('29.50'),
                'stock_quantity': 320,
                'image_url': 'https://images.unsplash.com/photo-1546484396-fb3fc6f95f98?auto=format&fit=crop&w=800&q=80',
                'description': 'Moisture-resistant structural OSB-3 panel for roof decking, wall sheathing, and subflooring.',
            },
            {
                'name': 'Architectural Asphalt Roof Shingles (Bundle / 3 m²)',
                'slug': 'architectural-asphalt-shingles',
                'category': 'roofing-materials',
                'supplier': 'supplier_apexroof',
                'price': Decimal('44.00'),
                'stock_quantity': 240,
                'image_url': 'https://images.unsplash.com/photo-1632759145351-1d592919f522?auto=format&fit=crop&w=800&q=80',
                'description': 'Dual-layer fiberglass architectural shingles with basalt granules. Class A fire rating and 130 mph wind warranty.',
            },
            {
                'name': 'Galvanized Anthracite Metal Roofing Sheet (2m)',
                'slug': 'galvanized-metal-roofing-sheet',
                'category': 'roofing-materials',
                'supplier': 'supplier_apexroof',
                'price': Decimal('36.00'),
                'stock_quantity': 190,
                'image_url': 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
                'description': '0.5mm steel corrugated roofing profile with RAL 7016 matte polyester coating and 275 g/m² zinc protection.',
            },
            {
                'name': 'Cordless Brushless Hammer Drill 18V XR Kit',
                'slug': 'cordless-brushless-hammer-drill-18v',
                'category': 'power-tools',
                'supplier': 'supplier_protool',
                'price': Decimal('189.00'),
                'stock_quantity': 45,
                'image_url': 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80',
                'description': 'Heavy-duty 18V brushless combi hammer drill delivering 95 Nm torque, includes two 5.0Ah Li-Ion batteries and charger.',
            },
            {
                'name': 'SDS-Max Rotary Demolition Hammer 1500W',
                'slug': 'sds-max-rotary-demolition-hammer',
                'category': 'power-tools',
                'supplier': 'supplier_protool',
                'price': Decimal('249.00'),
                'stock_quantity': 28,
                'image_url': 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
                'description': 'Industrial rotary hammer with 12.5J impact energy and active vibration control for concrete drilling and chiseling.',
            },
            {
                'name': '360° Self-Leveling Green Laser Level',
                'slug': 'self-leveling-green-laser-level',
                'category': 'power-tools',
                'supplier': 'supplier_protool',
                'price': Decimal('135.00'),
                'stock_quantity': 55,
                'image_url': 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?auto=format&fit=crop&w=800&q=80',
                'description': '3x360° green beam laser level with magnetic bracket, Li-Ion battery pack, and ±2mm/10m leveling accuracy.',
            },
            {
                'name': 'Stone Wool Thermal Insulation Slabs 100mm (Pack)',
                'slug': 'stone-wool-insulation-100mm',
                'category': 'insulation-drywall',
                'supplier': 'supplier_apexroof',
                'price': Decimal('52.00'),
                'stock_quantity': 160,
                'image_url': 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80',
                'description': 'Non-combustible basalt rock wool slabs for pitched roofs, facades, and acoustic partition walls (3.6 m² per pack).',
            },
            {
                'name': 'Moisture-Resistant Gypsum Drywall Board 12.5mm',
                'slug': 'moisture-resistant-drywall-12-5mm',
                'category': 'insulation-drywall',
                'supplier': 'guest_user',
                'price': Decimal('16.40'),
                'stock_quantity': 400,
                'image_url': 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=800&q=80',
                'description': 'Impregnated green plasterboard 2500x1200x12.5mm with tapered edges for bathrooms, kitchens, and humid interiors.',
            },
            {
                'name': 'PEX-a Underfloor Heating Pipe Roll 16x2.0mm (200m)',
                'slug': 'pex-a-underfloor-heating-pipe-200m',
                'category': 'plumbing-heating',
                'supplier': 'guest_user',
                'price': Decimal('175.00'),
                'stock_quantity': 75,
                'image_url': 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80',
                'description': 'Cross-linked polyethylene pipe with EVOH oxygen barrier for hydronic floor heating and radiator distribution.',
            },
            {
                'name': 'Interior Washable Matte Acrylic Paint (10L, Pure White)',
                'slug': 'interior-matte-acrylic-paint-10l',
                'category': 'paints-finishes',
                'supplier': 'guest_user',
                'price': Decimal('64.00'),
                'stock_quantity': 110,
                'image_url': 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=800&q=80',
                'description': 'Zero-VOC, high-opacity scrub-resistant interior wall & ceiling paint. Covers up to 120 m² per 10L bucket.',
            },
            {
                'name': 'Self-Leveling Floor Screed Compound (25kg Bag)',
                'slug': 'self-leveling-floor-screed-25kg',
                'category': 'paints-finishes',
                'supplier': 'supplier_eurocement',
                'price': Decimal('19.80'),
                'stock_quantity': 280,
                'image_url': 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=800&q=80',
                'description': 'Fast-setting polymer-modified floor leveling compound (2-30mm thickness), walkable in 4 hours and compatible with heated floors.',
            },
        ]

        products = {}
        for prod_data in products_data:
            prod, _ = Product.objects.update_or_create(
                slug=prod_data['slug'],
                defaults={
                    'name': prod_data['name'],
                    'category': categories[prod_data['category']],
                    'supplier': suppliers[prod_data['supplier']],
                    'price': prod_data['price'],
                    'stock_quantity': prod_data['stock_quantity'],
                    'image_url': prod_data['image_url'],
                    'description': prod_data['description'],
                    'is_active': True,
                }
            )
            products[prod.slug] = prod

        # Create sample orders for guest_user if none exist yet
        guest_user = User.objects.get(username='guest_user')
        if not Order.objects.filter(user=guest_user).exists():
            order1 = Order.objects.create(
                user=guest_user,
                status='completed',
                total_amount=Decimal('372.50'),
                shipping_address='142 Industrial Ave, Site Sector B',
            )
            OrderItem.objects.create(
                order=order1,
                product=products['portland-cement-m500-50kg'],
                quantity=15,
                price_at_time=Decimal('14.50'),
            )
            OrderItem.objects.create(
                order=order1,
                product=products['crushed-granite-gravel-1t'],
                quantity=2,
                price_at_time=Decimal('55.00'),
            )
            OrderItem.objects.create(
                order=order1,
                product=products['washed-river-sand-1t'],
                quantity=1,
                price_at_time=Decimal('45.00'),
            )

            order2 = Order.objects.create(
                user=guest_user,
                status='shipped',
                total_amount=Decimal('324.00'),
                shipping_address='89 Oakwood Lane, Renovation Project',
            )
            OrderItem.objects.create(
                order=order2,
                product=products['cordless-brushless-hammer-drill-18v'],
                quantity=1,
                price_at_time=Decimal('189.00'),
            )
            OrderItem.objects.create(
                order=order2,
                product=products['self-leveling-green-laser-level'],
                quantity=1,
                price_at_time=Decimal('135.00'),
            )

        self.stdout.write(self.style.SUCCESS(
            f'Successfully seeded {Category.objects.count()} categories, '
            f'{SupplierProfile.objects.count()} suppliers, '
            f'{Product.objects.count()} products, and '
            f'{Order.objects.count()} orders!'
        ))

