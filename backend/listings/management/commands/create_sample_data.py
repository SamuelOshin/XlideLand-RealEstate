import os
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from listings.models import Listing, ListingAnalytics, PropertyCategory, PropertyFeature
from realtors.models import Realtor


SEED_LISTINGS = [
    {
        'title': 'Contemporary 5-Bedroom Detached Residence in Lekki Phase 1',
        'address': '14 Admiralty Way, Lekki Phase 1',
        'city': 'Lagos',
        'state': 'Lagos',
        'zipcode': '106104',
        'neighborhood': 'Lekki Phase 1',
        'description': (
            'Well-proportioned five-bedroom detached residence featuring double-volume living '
            'areas, fitted kitchen, private swimming pool, boys quarters, and 24-hour estate security.'
        ),
        'price': 480000000,
        'listing_type': 'sale',
        'category_slug': 'luxury',
        'property_type': 'house',
        'bedrooms': 5,
        'bathrooms': 5,
        'garage': 3,
        'parking_spaces': 4,
        'sqft': 5200,
        'lot_size': 0.16,
        'year_built': 2023,
        'floors': 2,
        'is_featured': True,
        'photo_main': '1.jpg',
        'photos': ['02.jpg', '03.jpg', '04.jpg'],
        'features': ['Swimming Pool', 'Smart Home Technology', '24/7 Security', 'Parking Garage'],
    },
    {
        'title': 'Waterfront 4-Bedroom Sky Penthouse in Victoria Island',
        'address': '82 Adeola Odeku Street, Victoria Island',
        'city': 'Lagos',
        'state': 'Lagos',
        'zipcode': '106104',
        'neighborhood': 'Victoria Island',
        'description': (
            'Elevated penthouse suite overlooking Victoria Island with wrap-around terrace, '
            'private elevator lobby, concierge desk, backup power, and resort pool deck.'
        ),
        'price': 650000000,
        'listing_type': 'sale',
        'category_slug': 'waterfront',
        'property_type': 'penthouse',
        'bedrooms': 4,
        'bathrooms': 4,
        'garage': 2,
        'parking_spaces': 3,
        'sqft': 4100,
        'lot_size': 0,
        'year_built': 2024,
        'floors': 1,
        'is_featured': True,
        'photo_main': '02.jpg',
        'photos': ['03.jpg', '05.jpg', '1.jpg'],
        'features': ['Panoramic City Views', 'Elevator Access', 'Concierge Service', 'Central Air Conditioning'],
    },
    {
        'title': 'Ambassadorial 6-Bedroom Villa in Maitama',
        'address': '19 Aguiyi Ironsi Street, Maitama',
        'city': 'Abuja',
        'state': 'FCT',
        'zipcode': '900271',
        'neighborhood': 'Maitama',
        'description': (
            'Private diplomatic-zone villa set on expansive landscaped grounds in Maitama with '
            'dual reception lounges, guest chalet, pool house, and gated security post.'
        ),
        'price': 920000000,
        'listing_type': 'sale',
        'category_slug': 'luxury',
        'property_type': 'villa',
        'bedrooms': 6,
        'bathrooms': 6,
        'garage': 4,
        'parking_spaces': 6,
        'sqft': 7800,
        'lot_size': 0.35,
        'year_built': 2022,
        'floors': 2,
        'is_featured': True,
        'photo_main': '03.jpg',
        'photos': ['04.jpg', '7.jpg', '1.jpg'],
        'features': ['Swimming Pool', 'Garden', '24/7 Security', 'Walk-in Closets'],
    },
    {
        'title': 'Serviced 3-Bedroom Apartment in Old Ikoyi',
        'address': '27 Bourdillon Road, Ikoyi',
        'city': 'Lagos',
        'state': 'Lagos',
        'zipcode': '106104',
        'neighborhood': 'Ikoyi',
        'description': (
            'Quiet, tree-lined apartment residence in Old Ikoyi offering bright open-plan living, '
            'fitted Bosch kitchen, gym access, swimming pool, and uninterrupted power supply.'
        ),
        'price': 2800000,
        'listing_type': 'rent',
        'category_slug': 'residential',
        'property_type': 'apartment',
        'bedrooms': 3,
        'bathrooms': 3,
        'garage': 2,
        'parking_spaces': 2,
        'sqft': 2450,
        'lot_size': 0,
        'year_built': 2023,
        'floors': 1,
        'is_featured': True,
        'photo_main': '04.jpg',
        'photos': ['05.jpg', '02.jpg', '1.jpg'],
        'features': ['Fitness Center', 'Swimming Pool', '24/7 Security', 'High-Speed Internet'],
    },
    {
        'title': 'Modern 4-Bedroom Terrace Townhouse in Wuse II',
        'address': '41 Aminu Kano Crescent, Wuse II',
        'city': 'Abuja',
        'state': 'FCT',
        'zipcode': '900288',
        'neighborhood': 'Wuse II',
        'description': (
            'Sleek three-level terrace townhouse close to Wuse II dining and commercial hubs, '
            'complete with rooftop lounge, en-suite bedrooms, and private courtyard parking.'
        ),
        'price': 295000000,
        'listing_type': 'sale',
        'category_slug': 'residential',
        'property_type': 'townhouse',
        'bedrooms': 4,
        'bathrooms': 4,
        'garage': 2,
        'parking_spaces': 3,
        'sqft': 3300,
        'lot_size': 0.08,
        'year_built': 2023,
        'floors': 3,
        'is_featured': True,
        'photo_main': '05.jpg',
        'photos': ['7.jpg', '03.jpg', '02.jpg'],
        'features': ['Rooftop Terrace', 'Smart Home Technology', '24/7 Security', 'Balcony'],
    },
    {
        'title': 'Executive 3-Bedroom Residence in Asokoro',
        'address': '11 Yakubu Gowon Crescent, Asokoro',
        'city': 'Abuja',
        'state': 'FCT',
        'zipcode': '900231',
        'neighborhood': 'Asokoro',
        'description': (
            'Calm, well-appointed residence in Asokoro offering generous living rooms, '
            'modern cabinetry, landscaped terrace, and reliable estate infrastructure.'
        ),
        'price': 1900000,
        'listing_type': 'rent',
        'category_slug': 'residential',
        'property_type': 'condo',
        'bedrooms': 3,
        'bathrooms': 3,
        'garage': 2,
        'parking_spaces': 2,
        'sqft': 2300,
        'lot_size': 0,
        'year_built': 2022,
        'floors': 1,
        'is_featured': True,
        'photo_main': '7.jpg',
        'photos': ['1.jpg', '04.jpg', '05.jpg'],
        'features': ['Central Air Conditioning', 'In-Unit Laundry', '24/7 Security', 'Balcony'],
    },
    {
        'title': 'Architectural Loft Residence in Ikeja GRA',
        'address': '9 Joel Ogunnaike Street, Ikeja GRA',
        'city': 'Lagos',
        'state': 'Lagos',
        'zipcode': '100271',
        'neighborhood': 'Ikeja GRA',
        'description': (
            'Double-height loft residence tucked inside serene Ikeja GRA, ten minutes from the '
            'airport, featuring minimalist concrete-and-timber finishes and private study.'
        ),
        'price': 210000000,
        'listing_type': 'sale',
        'category_slug': 'loft',
        'property_type': 'loft',
        'bedrooms': 3,
        'bathrooms': 3,
        'garage': 2,
        'parking_spaces': 2,
        'sqft': 2700,
        'lot_size': 0.09,
        'year_built': 2024,
        'floors': 2,
        'is_featured': False,
        'photo_main': '03.jpg',
        'photos': ['1.jpg', '05.jpg'],
        'features': ['Hardwood Floors', 'High-Speed Internet', 'Parking Garage'],
    },
    {
        'title': 'Grade-A Commercial Office Floor in Victoria Island',
        'address': '105 Ahmadu Bello Way, Victoria Island',
        'city': 'Lagos',
        'state': 'Lagos',
        'zipcode': '106104',
        'neighborhood': 'Victoria Island',
        'description': (
            'Open-plan commercial floor ready for corporate fit-out with raised access flooring, '
            'central HVAC, dual standby generators, and multi-level basement parking.'
        ),
        'price': 4500000,
        'listing_type': 'rent',
        'category_slug': 'commercial',
        'property_type': 'commercial',
        'bedrooms': 1,
        'bathrooms': 4,
        'garage': 6,
        'parking_spaces': 8,
        'sqft': 4800,
        'lot_size': 0,
        'year_built': 2023,
        'floors': 1,
        'is_featured': False,
        'photo_main': '02.jpg',
        'photos': ['04.jpg', '7.jpg'],
        'features': ['Elevator Access', 'Central Air Conditioning', '24/7 Security', 'High-Speed Internet'],
    },
    {
        'title': '4-Bedroom Family Home in Gwarinpa Estate',
        'address': '32 3rd Avenue, Gwarinpa',
        'city': 'Abuja',
        'state': 'FCT',
        'zipcode': '900108',
        'neighborhood': 'Gwarinpa',
        'description': (
            'Spacious detached family home in a serene Gwarinpa cul-de-sac with paved compound, '
            'fitted kitchen, family lounge, and attached guest room.'
        ),
        'price': 165000000,
        'listing_type': 'sale',
        'category_slug': 'residential',
        'property_type': 'house',
        'bedrooms': 4,
        'bathrooms': 4,
        'garage': 2,
        'parking_spaces': 4,
        'sqft': 3600,
        'lot_size': 0.14,
        'year_built': 2021,
        'floors': 2,
        'is_featured': False,
        'photo_main': '1.jpg',
        'photos': ['7.jpg', '05.jpg'],
        'features': ['Garden', 'Parking Garage', '24/7 Security'],
    },
    {
        'title': '2-Bedroom Serviced Apartment in Lekki Chevron',
        'address': '6 Chevron Drive, Lekki',
        'city': 'Lagos',
        'state': 'Lagos',
        'zipcode': '106104',
        'neighborhood': 'Lekki',
        'description': (
            'Move-in-ready two-bedroom apartment in a gated Chevron Drive mini-estate with clean '
            'treated water, fitted wardrobes, and 24-hour power.'
        ),
        'price': 950000,
        'listing_type': 'rent',
        'category_slug': 'residential',
        'property_type': 'apartment',
        'bedrooms': 2,
        'bathrooms': 2,
        'garage': 1,
        'parking_spaces': 2,
        'sqft': 1450,
        'lot_size': 0,
        'year_built': 2023,
        'floors': 1,
        'is_featured': False,
        'photo_main': '04.jpg',
        'photos': ['02.jpg', '1.jpg'],
        'features': ['24/7 Security', 'High-Speed Internet', 'Balcony'],
    },
]


class Command(BaseCommand):
    help = 'Seed XlideLand Lagos & Abuja sample properties, categories, features, and realtor'

    def add_arguments(self, parser):
        parser.add_argument(
            '--media-base-url',
            default=os.getenv('SEED_MEDIA_BASE_URL', 'http://127.0.0.1:8000/media/mock-property'),
            help='Base URL used for seeded listing photo URLs',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        base_url = options['media_base_url'].rstrip('/')

        categories = {}
        for name, slug, desc in [
            ('Luxury', 'luxury', 'High-end residences and villas'),
            ('Residential', 'residential', 'Family homes and serviced apartments'),
            ('Commercial', 'commercial', 'Office and commercial spaces'),
            ('Waterfront', 'waterfront', 'Waterfront apartments and penthouses'),
            ('Loft', 'loft', 'Modern loft residences'),
        ]:
            cat, _ = PropertyCategory.objects.get_or_create(
                slug=slug,
                defaults={'name': name, 'description': desc},
            )
            categories[slug] = cat

        features_map = {}
        for name, cat, icon in [
            ('Swimming Pool', 'exterior', 'pool'),
            ('Smart Home Technology', 'interior', 'smart'),
            ('Hardwood Floors', 'interior', 'floor'),
            ('Walk-in Closets', 'interior', 'storage'),
            ('Fitness Center', 'amenity', 'fitness'),
            ('Concierge Service', 'amenity', 'service'),
            ('Rooftop Terrace', 'exterior', 'outdoor'),
            ('In-Unit Laundry', 'interior', 'utility'),
            ('Panoramic City Views', 'exterior', 'view'),
            ('24/7 Security', 'amenity', 'security'),
            ('High-Speed Internet', 'amenity', 'technology'),
            ('Parking Garage', 'exterior', 'parking'),
            ('Central Air Conditioning', 'interior', 'hvac'),
            ('Balcony', 'exterior', 'outdoor'),
            ('Garden', 'exterior', 'outdoor'),
            ('Elevator Access', 'amenity', 'accessibility'),
        ]:
            feat, _ = PropertyFeature.objects.get_or_create(
                name=name,
                defaults={'category': cat, 'icon': icon},
            )
            features_map[name] = feat

        User = get_user_model()
        realtor_user, created_user = User.objects.get_or_create(
            username='opeyemi@xlideland.com',
            defaults={
                'email': 'opeyemi@xlideland.com',
                'first_name': 'Opeyemi',
                'last_name': 'XlideLand',
                'is_staff': True,
                'is_active': True,
            },
        )
        if created_user:
            realtor_user.set_unusable_password()
            realtor_user.save(update_fields=['password'])

        realtor, _ = Realtor.objects.get_or_create(
            email='opeyemi@xlideland.com',
            defaults={
                'user': realtor_user,
                'name': 'Opeyemi',
                'title': 'Founder & Lead Advisor',
                'photo': 'photos/default-realtor.jpg',
                'description': 'Founder of XlideLand, advising buyers and renters across Lagos and Abuja.',
                'phone': '+2349076614145',
                'languages': 'English, Yoruba',
                'specializations': 'Lagos & Abuja Residential, Waterfront Penthouses, Commercial Advisory',
                'is_mvp': True,
                'is_active': True,
            },
        )

        created_count = 0
        updated_count = 0

        for item in SEED_LISTINGS:
            photos = item['photos']
            defaults = {
                'realtor': realtor,
                'address': item['address'],
                'city': item['city'],
                'state': item['state'],
                'zipcode': item['zipcode'],
                'neighborhood': item['neighborhood'],
                'description': item['description'],
                'price': item['price'],
                'listing_type': item['listing_type'],
                'category': categories[item['category_slug']],
                'property_type': item['property_type'],
                'bedrooms': item['bedrooms'],
                'bathrooms': item['bathrooms'],
                'garage': item['garage'],
                'parking_spaces': item['parking_spaces'],
                'sqft': item['sqft'],
                'lot_size': item['lot_size'],
                'year_built': item['year_built'],
                'floors': item['floors'],
                'is_published': True,
                'is_featured': item['is_featured'],
                'photo_main': f"{base_url}/{item['photo_main']}",
                'photo_1': f"{base_url}/{photos[0]}" if len(photos) > 0 else '',
                'photo_2': f"{base_url}/{photos[1]}" if len(photos) > 1 else '',
                'photo_3': f"{base_url}/{photos[2]}" if len(photos) > 2 else '',
            }

            listing, created = Listing.objects.update_or_create(
                title=item['title'],
                defaults=defaults,
            )
            listing.features.set([features_map[name] for name in item['features'] if name in features_map])
            ListingAnalytics.objects.get_or_create(listing=listing)

            if created:
                created_count += 1
            else:
                updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Seed complete: {created_count} created, {updated_count} updated (total={Listing.objects.count()}).'
            )
        )
