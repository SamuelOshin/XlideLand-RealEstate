from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ("listings", "0005_alter_listing_photo_1_alter_listing_photo_2_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="listing",
            name="list_date",
            field=models.DateTimeField(blank=True, default=django.utils.timezone.now),
        ),
    ]
